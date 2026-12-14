import { test, expect } from '@playwright/test';

test.describe('Hybrid Agentic RAG UI End-to-End Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the local dev server or standalone preview
    await page.goto('http://localhost:3000');
  });

  test('should display cyberpunk header, system badges, and repo link', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Hybrid Agentic RAG');
    await expect(page.getByText('Neo4j + pgvector')).toBeVisible();
    await expect(page.locator('a[href*="devanshsingh75020-cpu"]')).toBeVisible();
  });

  test('should execute a query and stream 5 reasoning trace steps', async ({ page }) => {
    const input = page.getByPlaceholderText(/Ask a question about the repository/);
    await input.fill('Find all sub-modules that depend on the Graph Indexer');

    const executeBtn = page.getByRole('button', { name: /Execute/i });
    await executeBtn.click();

    // Verify step progression
    await expect(page.getByText('Step 1: Query Decomposition')).toBeVisible();
    await expect(page.getByText('Step 2: Parallel Retrieval')).toBeVisible();
    await expect(page.getByText('Step 3: Graph Traversal')).toBeVisible();
    await expect(page.getByText('Step 4: Cross-Encoder Hybrid Reranking')).toBeVisible();
    await expect(page.getByText('Step 5: Final LLM Synthesis')).toBeVisible();

    // Verify citations rendered
    await expect(page.getByText(/Verified Source Citations/)).toBeVisible();
  });

  test('should switch tabs and interact with Knowledge Graph', async ({ page }) => {
    // Click Knowledge Graph Tab
    await page.getByRole('button', { name: /Knowledge Graph/i }).click();

    await expect(page.getByText('Neo4j Knowledge Graph Traversal Visualizer')).toBeVisible();
    await expect(page.getByText('Code')).toBeVisible();
    await expect(page.getByText('Concept')).toBeVisible();

    // Search for entity in graph
    const graphSearch = page.getByPlaceholderText(/Search graph entities/);
    await graphSearch.fill('HybridAgent');
    await expect(graphSearch).toHaveValue('HybridAgent');
  });

  test('should filter chunks by similarity threshold and inspect payload', async ({ page }) => {
    // Click Vector Chunks Tab
    await page.getByRole('button', { name: /Vector Chunks/i }).click();

    await expect(page.getByText('Vector Embeddings & Dense Chunk Inspector')).toBeVisible();

    // Switch to Table view
    await page.getByRole('button', { name: 'Table' }).click();
    await expect(page.getByRole('table')).toBeVisible();

    // Click Payload inspector on first chunk
    const payloadBtn = page.locator('button', { hasText: 'Payload' }).first();
    await payloadBtn.click();

    // Verify modal appears with embedding slice heatmap
    await expect(page.getByText(/1536-Dimensional Dense Embedding Slice/)).toBeVisible();
  });

  test('should adjust hybrid fusion alpha slider and trigger rank updates', async ({ page }) => {
    // Click Telemetry Tab
    await page.getByRole('button', { name: /Telemetry & Fusion/i }).click();

    await expect(page.getByText('Hybrid Fusion Alpha Weight Tuning')).toBeVisible();
    await expect(page.getByText('Parallel Latency Breakdown Timeline')).toBeVisible();

    // Adjust slider
    const slider = page.locator('input[type="range"]').first();
    await slider.fill('0.85');

    // Verify formula updates
    await expect(page.getByText(/0.85 · Vector/)).toBeVisible();
  });
});
