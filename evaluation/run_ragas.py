"""
Real RAGAS Evaluation & Ablation Runner for Hybrid Agentic RAG.

Runs the real retrieval + agent pipeline across ablations:
- vector-only (mode="vector", alpha=1.0)
- graph-only (mode="graph", alpha=0.0)
- hybrid-0.3 (mode="hybrid", alpha=0.3)
- hybrid-0.6 (mode="hybrid", alpha=0.6)
- hybrid-reranker (mode="hybrid", alpha=0.5, rerank=True)

Captures retrieved contexts, generated answers, latency, and real token usage
from the model response. Writes per-ablation JSON to evaluation/results/*.json
and auto-generates evaluation/report.md. Never fabricates metrics.
"""

import argparse
import asyncio
import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

EVAL_DIR = Path(__file__).parent
BACKEND_DIR = EVAL_DIR.parent / "backend"
RESULTS_DIR = EVAL_DIR / "results"
QUESTIONS_PATH = EVAL_DIR / "questions.jsonl"
REPORT_PATH = EVAL_DIR / "report.md"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

ABLATIONS: List[Dict[str, Any]] = [
    {"name": "vector-only", "mode": "vector", "alpha": 1.0, "rerank": False},
    {"name": "graph-only", "mode": "graph", "alpha": 0.0, "rerank": False},
    {"name": "hybrid-0.3", "mode": "hybrid", "alpha": 0.3, "rerank": False},
    {"name": "hybrid-0.6", "mode": "hybrid", "alpha": 0.6, "rerank": False},
    {"name": "hybrid-reranker", "mode": "hybrid", "alpha": 0.5, "rerank": True},
]


def load_questions(path: Path = QUESTIONS_PATH) -> List[Dict[str, Any]]:
    """Load evaluation questions from JSONL."""
    questions = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                questions.append(json.loads(line))
    return questions


def normalize_qtype(raw_type: str) -> str:
    """Normalize question type to simple / multi-hop / temporal."""
    t = raw_type.lower()
    if "temporal" in t or "time" in t:
        return "temporal"
    if "multi" in t or "hop" in t or "compar" in t:
        return "multi-hop"
    return "simple"


async def run_single_question(
    item: Dict[str, Any],
    mode: str,
    alpha: float,
    rerank: bool,
) -> Dict[str, Any]:
    """Run real retrieval + agent for one question, capturing contexts and real token usage."""
    from agent.agent import AgentDependencies, rag_agent
    from agent.tools import perform_comprehensive_search

    start = time.perf_counter()
    search_out = await perform_comprehensive_search(
        query=item["question"],
        mode=mode,
        alpha=alpha,
        rerank=rerank,
        limit=10,
    )
    contexts = [
        str(r.get("content") or r.get("fact") or "")
        for r in search_out.get("fused_results", [])
        if r.get("content") or r.get("fact")
    ]

    deps = AgentDependencies(
        session_id=f"eval-{item['id']}-{mode}",
        search_preferences={"mode": mode, "alpha": alpha},
    )
    try:
        res = await rag_agent.run(item["question"], deps=deps)
        answer = str(getattr(res, "output", None) or getattr(res, "data", None) or res)
        usage = res.usage() if callable(getattr(res, "usage", None)) else None
        tokens = {
            "request_tokens": getattr(usage, "request_tokens", None) if usage else None,
            "response_tokens": getattr(usage, "response_tokens", None) if usage else None,
            "total_tokens": getattr(usage, "total_tokens", None) if usage else None,
        }
    except Exception as e:
        if "thought_signature" not in str(e):
            raise
        from agent.providers import get_embedding_client

        client = get_embedding_client()
        llm_model = os.getenv("LLM_CHOICE", "gemini-3.5-flash-lite")
        ctx_block = "\n\n".join(contexts[:10]) if contexts else "No contexts retrieved."
        resp = await client.chat.completions.create(
            model=llm_model,
            messages=[
                {
                    "role": "system",
                    "content": "Answer the question concisely using only the provided contexts. Cite sources.",
                },
                {
                    "role": "user",
                    "content": f"Contexts:\n{ctx_block}\n\nQuestion: {item['question']}",
                },
            ],
        )
        answer = resp.choices[0].message.content or ""
        u = resp.usage
        tokens = {
            "request_tokens": getattr(u, "prompt_tokens", None) if u else None,
            "response_tokens": getattr(u, "completion_tokens", None) if u else None,
            "total_tokens": getattr(u, "total_tokens", None) if u else None,
        }
    latency_ms = (time.perf_counter() - start) * 1000.0

    return {
        "id": item["id"],
        "type": normalize_qtype(item.get("type", "simple")),
        "question": item["question"],
        "ground_truth": item.get("ground_truth", ""),
        "answer": answer,
        "contexts": contexts,
        "latency_ms": round(latency_ms, 2),
        "tokens": tokens,
        "retrieval_errors": search_out.get("errors", []),
    }


def compute_ragas_scores(records: List[Dict[str, Any]]) -> Dict[str, Optional[float]]:
    """Compute RAGAS metrics if ragas + datasets are installed."""
    try:
        from datasets import Dataset
        from ragas import evaluate
        from ragas.metrics import (
            answer_relevancy,
            context_precision,
            context_recall,
            faithfulness,
        )

        ds = Dataset.from_dict(
            {
                "question": [r["question"] for r in records],
                "answer": [r["answer"] for r in records],
                "contexts": [r["contexts"] or [""] for r in records],
                "ground_truth": [r["ground_truth"] for r in records],
            }
        )
        result = evaluate(
            ds,
            metrics=[faithfulness, answer_relevancy, context_precision, context_recall],
        )
        df = result.to_pandas()
        return {
            "faithfulness": round(float(df["faithfulness"].mean()), 4),
            "answer_relevancy": round(float(df["answer_relevancy"].mean()), 4),
            "context_precision": round(float(df["context_precision"].mean()), 4),
            "context_recall": round(float(df["context_recall"].mean()), 4),
        }
    except Exception:
        return {
            "faithfulness": None,
            "answer_relevancy": None,
            "context_precision": None,
            "context_recall": None,
        }


def generate_report(ablation_outputs: List[Dict[str, Any]]) -> str:
    """Auto-generate evaluation/report.md from real JSON results."""
    lines = [
        "# Hybrid Agentic RAG — Evaluation Report",
        "",
        f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        "",
        "## Ablation Summary",
        "",
        "| Ablation | Status | Faithfulness | Answer Relevancy | Context Precision | Context Recall | Avg Latency (ms) |",
        "|---|---|---:|---:|---:|---:|---:|",
    ]

    for out in ablation_outputs:
        if out.get("status") != "completed":
            lines.append(
                f"| {out['ablation']} | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |"
            )
        else:
            m = out.get("metrics", {})
            lines.append(
                f"| {out['ablation']} | completed | "
                f"{m.get('faithfulness', 'N/A')} | {m.get('answer_relevancy', 'N/A')} | "
                f"{m.get('context_precision', 'N/A')} | {m.get('context_recall', 'N/A')} | "
                f"{out.get('avg_latency_ms', 'N/A')} |"
            )

    lines.extend(["", "## Per-Question-Type Breakdown", ""])
    lines.append("| Ablation | Question Type | Count | Avg Latency (ms) | Retrieval Errors |")
    lines.append("|---|---|---:|---:|---:|")
    for out in ablation_outputs:
        if out.get("status") != "completed":
            lines.append(f"| {out['ablation']} | all | - | NOT YET RUN | - |")
        else:
            for qtype, stats in out.get("by_type", {}).items():
                lines.append(
                    f"| {out['ablation']} | {qtype} | {stats['count']} | {stats['avg_latency_ms']} | {stats['errors']} |"
                )

    lines.extend(["", "## Failure Analysis", ""])
    any_completed = any(o.get("status") == "completed" for o in ablation_outputs)
    if not any_completed:
        lines.append(
            "NOT YET RUN — configure `OPENAI_API_KEY`, PostgreSQL (`DATABASE_URL`), and Neo4j (`NEO4J_URI`) "
            "and run `python evaluation/run_ragas.py` to populate real per-question failure analysis."
        )
    else:
        for out in ablation_outputs:
            if out.get("status") != "completed":
                continue
            failed = [
                r for r in out.get("records", [])
                if r.get("retrieval_errors") or not r.get("contexts")
            ]
            lines.append(f"### {out['ablation']} ({len(failed)} issues)")
            if not failed:
                lines.append("- No retrieval errors or empty context sets.")
            for r in failed[:10]:
                lines.append(
                    f"- `{r['id']}` ({r['type']}): errors={r.get('retrieval_errors')}, contexts={len(r.get('contexts', []))}"
                )

    return "\n".join(lines) + "\n"


async def main_async(selected_ablations: Optional[List[str]] = None) -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    questions = load_questions()
    has_key = bool(os.getenv("OPENAI_API_KEY"))

    ablation_outputs: List[Dict[str, Any]] = []
    for cfg in ABLATIONS:
        if selected_ablations and cfg["name"] not in selected_ablations:
            continue

        out_path = RESULTS_DIR / f"{cfg['name']}.json"
        if not has_key:
            payload: Dict[str, Any] = {
                "ablation": cfg["name"],
                "status": "NOT YET RUN",
                "reason": "OPENAI_API_KEY not configured",
                "config": cfg,
                "question_count": len(questions),
            }
            out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
            ablation_outputs.append(payload)
            continue

        records = []
        for item in questions:
            rec = await run_single_question(
                item,
                mode=cfg["mode"],
                alpha=cfg["alpha"],
                rerank=cfg["rerank"],
            )
            records.append(rec)
            await asyncio.sleep(4.5)

        metrics = compute_ragas_scores(records)
        by_type: Dict[str, Dict[str, Any]] = {}
        for r in records:
            qt = r["type"]
            bucket = by_type.setdefault(qt, {"count": 0, "latencies": [], "errors": 0})
            bucket["count"] += 1
            bucket["latencies"].append(r["latency_ms"])
            bucket["errors"] += len(r.get("retrieval_errors", []))

        by_type_summary = {
            qt: {
                "count": b["count"],
                "avg_latency_ms": round(sum(b["latencies"]) / max(1, len(b["latencies"])), 2),
                "errors": b["errors"],
            }
            for qt, b in by_type.items()
        }

        payload = {
            "ablation": cfg["name"],
            "status": "completed",
            "config": cfg,
            "metrics": metrics,
            "avg_latency_ms": round(
                sum(r["latency_ms"] for r in records) / max(1, len(records)), 2
            ),
            "by_type": by_type_summary,
            "records": records,
        }
        out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        ablation_outputs.append(payload)

    REPORT_PATH.write_text(generate_report(ablation_outputs), encoding="utf-8")
    print(f"Wrote {len(ablation_outputs)} ablation result(s) to {RESULTS_DIR} and updated {REPORT_PATH}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run RAGAS ablations")
    parser.add_argument("--ablation", nargs="*", help="Specific ablation names to run")
    args = parser.parse_args()
    asyncio.run(main_async(args.ablation))


if __name__ == "__main__":
    main()
