<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSavingsGoalRequest;
use App\Http\Requests\UpdateSavingsGoalRequest;
use App\Http\Resources\SavingsGoalResource;
use App\Models\SavingsGoal;
use App\Services\SavingsGoalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SavingsGoalController extends Controller
{
    public function __construct(private readonly SavingsGoalService $goals) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', SavingsGoal::class);

        return SavingsGoalResource::collection(
            $this->goals->listFor($request->user()),
        );
    }

    public function store(StoreSavingsGoalRequest $request): JsonResponse
    {
        $goal = $this->goals->create(
            $request->user(),
            $request->safe()->only(['name', 'description', 'target_amount', 'target_date']),
        );

        return (new SavingsGoalResource($goal))
            ->response()
            ->setStatusCode(201);
    }

    public function show(SavingsGoal $savingsGoal): SavingsGoalResource
    {
        $this->authorize('view', $savingsGoal);

        return new SavingsGoalResource($this->goals->show($savingsGoal));
    }

    public function update(UpdateSavingsGoalRequest $request, SavingsGoal $savingsGoal): SavingsGoalResource
    {
        return new SavingsGoalResource(
            $this->goals->update(
                $savingsGoal,
                $request->safe()->only(['name', 'description', 'target_amount', 'target_date']),
            ),
        );
    }

    public function destroy(SavingsGoal $savingsGoal): JsonResponse
    {
        $this->authorize('delete', $savingsGoal);

        $this->goals->delete($savingsGoal);

        return response()->json([
            'message' => 'Savings goal deleted.',
        ]);
    }

    public function reopen(SavingsGoal $savingsGoal): SavingsGoalResource
    {
        $this->authorize('reopen', $savingsGoal);

        return new SavingsGoalResource($this->goals->reopen($savingsGoal));
    }
}
