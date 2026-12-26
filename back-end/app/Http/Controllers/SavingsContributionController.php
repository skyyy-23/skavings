<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSavingsContributionRequest;
use App\Http\Resources\SavingsContributionResource;
use App\Http\Resources\SavingsGoalResource;
use App\Models\SavingsContribution;
use App\Models\SavingsGoal;
use App\Services\SavingsGoalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SavingsContributionController extends Controller
{
    public function __construct(private readonly SavingsGoalService $goals) {}

    public function index(SavingsGoal $savingsGoal): AnonymousResourceCollection
    {
        $this->authorize('view', $savingsGoal);

        return SavingsContributionResource::collection(
            $this->goals->contributionsFor($savingsGoal),
        );
    }

    public function store(StoreSavingsContributionRequest $request, SavingsGoal $savingsGoal): JsonResponse
    {
        $contribution = $this->goals->addContribution(
            $savingsGoal,
            $request->safe()->only(['amount', 'contribution_date', 'note']),
        );

        return (new SavingsContributionResource($contribution))
            ->additional([
                'goal' => (new SavingsGoalResource($this->goals->show($savingsGoal->refresh())))->resolve(),
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(SavingsGoal $savingsGoal, SavingsContribution $savingsContribution): SavingsContributionResource
    {
        $this->authorize('view', $savingsGoal);
        $this->authorize('view', $savingsContribution);
        $this->assertContributionBelongsToGoal($savingsGoal, $savingsContribution);

        return new SavingsContributionResource($savingsContribution);
    }

    public function destroy(SavingsGoal $savingsGoal, SavingsContribution $savingsContribution): JsonResponse
    {
        $this->authorize('view', $savingsGoal);
        $this->authorize('delete', $savingsContribution);
        $this->assertContributionBelongsToGoal($savingsGoal, $savingsContribution);

        $goal = $this->goals->deleteContribution($savingsGoal, $savingsContribution);

        return response()->json([
            'message' => 'Contribution deleted.',
            'goal' => (new SavingsGoalResource($goal))->resolve(),
        ]);
    }

    private function assertContributionBelongsToGoal(SavingsGoal $goal, SavingsContribution $contribution): void
    {
        if ($contribution->savings_goal_id !== $goal->id) {
            abort(404);
        }
    }
}
