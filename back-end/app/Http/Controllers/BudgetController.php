<?php

namespace App\Http\Controllers;

use App\Http\Requests\BudgetOverviewRequest;
use App\Http\Requests\IndexBudgetRequest;
use App\Http\Requests\StoreBudgetRequest;
use App\Http\Requests\UpdateBudgetRequest;
use App\Http\Resources\BudgetOverviewResource;
use App\Http\Resources\BudgetResource;
use App\Models\Budget;
use App\Services\BudgetService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BudgetController extends Controller
{
    public function __construct(private readonly BudgetService $budgets) {}

    public function index(IndexBudgetRequest $request): AnonymousResourceCollection
    {
        $filters = $request->safe()->only(['month', 'year']);

        return BudgetResource::collection(
            $this->budgets->listFor(
                $request->user(),
                isset($filters['month']) ? (int) $filters['month'] : null,
                isset($filters['year']) ? (int) $filters['year'] : null,
            ),
        );
    }

    public function overview(BudgetOverviewRequest $request): BudgetOverviewResource
    {
        $filters = $request->safe()->only(['month', 'year']);

        return new BudgetOverviewResource(
            $this->budgets->overview(
                $request->user(),
                isset($filters['month']) ? (int) $filters['month'] : null,
                isset($filters['year']) ? (int) $filters['year'] : null,
            ),
        );
    }

    public function store(StoreBudgetRequest $request): JsonResponse
    {
        $budget = $this->budgets->create(
            $request->user(),
            $request->safe()->only(['category_id', 'amount', 'month', 'year']),
        );

        return (new BudgetResource($budget))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Budget $budget): BudgetResource
    {
        $this->authorize('view', $budget);

        return new BudgetResource($this->budgets->show($budget));
    }

    public function update(UpdateBudgetRequest $request, Budget $budget): BudgetResource
    {
        return new BudgetResource(
            $this->budgets->update(
                $budget,
                $request->safe()->only(['category_id', 'amount', 'month', 'year']),
            ),
        );
    }

    public function destroy(Budget $budget): JsonResponse
    {
        $this->authorize('delete', $budget);

        $this->budgets->delete($budget);

        return response()->json([
            'message' => 'Budget deleted.',
        ]);
    }
}
