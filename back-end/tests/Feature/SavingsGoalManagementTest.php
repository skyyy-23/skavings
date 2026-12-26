<?php

namespace Tests\Feature;

use App\Models\SavingsContribution;
use App\Models\SavingsGoal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SavingsGoalManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_create_savings_goal(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/v1/savings-goals', [
                'name' => 'Emergency Fund',
                'description' => 'Three months of expenses',
                'target_amount' => '15000.00',
                'target_date' => '2026-12-31',
                'user_id' => 999,
                'current_amount' => '500.00',
                'status' => 'completed',
            ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Emergency Fund')
            ->assertJsonPath('data.target_amount', '15000.00')
            ->assertJsonPath('data.current_amount', '0.00')
            ->assertJsonPath('data.remaining_amount', '15000.00')
            ->assertJsonPath('data.progress_percentage', '0.00')
            ->assertJsonPath('data.status', 'active');

        $this->assertDatabaseHas('savings_goals', [
            'user_id' => $user->id,
            'name' => 'Emergency Fund',
            'current_amount' => '0.00',
            'status' => 'active',
        ]);
    }

    public function test_user_can_retrieve_own_goals(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create([
            'name' => 'Laptop',
            'target_amount' => '2000.00',
        ]);

        $this->actingAs($user)
            ->getJson('/api/v1/savings-goals')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $goal->id)
            ->assertJsonPath('data.0.name', 'Laptop');

        $this->actingAs($user)
            ->getJson("/api/v1/savings-goals/{$goal->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $goal->id)
            ->assertJsonPath('data.remaining_amount', '2000.00');
    }

    public function test_user_cannot_retrieve_another_users_goal(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $goal = SavingsGoal::factory()->for($other)->create();

        $this->actingAs($user)
            ->getJson("/api/v1/savings-goals/{$goal->id}")
            ->assertNotFound();

        $this->actingAs($user)
            ->getJson('/api/v1/savings-goals')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_user_can_update_own_goal(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create([
            'name' => 'Trip',
            'target_amount' => '1000.00',
        ]);

        $this->actingAs($user)
            ->putJson("/api/v1/savings-goals/{$goal->id}", [
                'name' => 'Holiday trip',
                'description' => 'Updated',
                'target_amount' => '2500.50',
                'target_date' => '2027-06-01',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Holiday trip')
            ->assertJsonPath('data.target_amount', '2500.50')
            ->assertJsonPath('data.target_date', '2027-06-01');
    }

    public function test_user_can_delete_own_goal_and_contributions(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create();
        $contribution = SavingsContribution::factory()->for($goal, 'goal')->create();

        $this->actingAs($user)
            ->deleteJson("/api/v1/savings-goals/{$goal->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Savings goal deleted.');

        $this->assertDatabaseMissing('savings_goals', ['id' => $goal->id]);
        $this->assertDatabaseMissing('savings_contributions', ['id' => $contribution->id]);
    }

    public function test_contribution_updates_current_amount_and_history(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create([
            'target_amount' => '1000.00',
        ]);

        $this->actingAs($user)
            ->postJson("/api/v1/savings-goals/{$goal->id}/contributions", [
                'amount' => '250.25',
                'contribution_date' => '2026-12-10',
                'note' => 'First deposit',
            ])
            ->assertCreated()
            ->assertJsonPath('data.amount', '250.25')
            ->assertJsonPath('data.note', 'First deposit')
            ->assertJsonPath('goal.current_amount', '250.25')
            ->assertJsonPath('goal.remaining_amount', '749.75')
            ->assertJsonPath('goal.progress_percentage', '25.03')
            ->assertJsonPath('goal.status', 'active');

        $this->actingAs($user)
            ->getJson("/api/v1/savings-goals/{$goal->id}/contributions")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.amount', '250.25');

        $this->assertDatabaseHas('savings_goals', [
            'id' => $goal->id,
            'current_amount' => '250.25',
        ]);
    }

    public function test_contribution_cannot_exceed_remaining_target(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create([
            'target_amount' => '100.00',
            'current_amount' => '80.00',
        ]);
        SavingsContribution::factory()->for($goal, 'goal')->create([
            'amount' => '80.00',
        ]);

        $this->actingAs($user)
            ->postJson("/api/v1/savings-goals/{$goal->id}/contributions", [
                'amount' => '30.00',
                'contribution_date' => '2026-12-11',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['amount']);
    }

    public function test_completed_goal_cannot_receive_contributions_until_reopened(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create([
            'target_amount' => '100.00',
        ]);

        $this->actingAs($user)
            ->postJson("/api/v1/savings-goals/{$goal->id}/contributions", [
                'amount' => '100.00',
                'contribution_date' => '2026-12-12',
            ])
            ->assertCreated()
            ->assertJsonPath('goal.status', 'completed')
            ->assertJsonPath('goal.progress_percentage', '100.00')
            ->assertJsonPath('goal.remaining_amount', '0.00');

        $this->actingAs($user)
            ->postJson("/api/v1/savings-goals/{$goal->id}/contributions", [
                'amount' => '1.00',
                'contribution_date' => '2026-12-13',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['amount']);

        $this->actingAs($user)
            ->patchJson("/api/v1/savings-goals/{$goal->id}/reopen")
            ->assertOk()
            ->assertJsonPath('data.status', 'active');

        $this->actingAs($user)
            ->putJson("/api/v1/savings-goals/{$goal->id}", [
                'target_amount' => '150.00',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.remaining_amount', '50.00');
    }

    public function test_deleting_contribution_recalculates_amount_and_status(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create([
            'target_amount' => '100.00',
        ]);

        $response = $this->actingAs($user)
            ->postJson("/api/v1/savings-goals/{$goal->id}/contributions", [
                'amount' => '100.00',
                'contribution_date' => '2026-12-12',
            ])
            ->assertCreated();

        $contributionId = $response->json('data.id');

        $this->actingAs($user)
            ->deleteJson("/api/v1/savings-goals/{$goal->id}/contributions/{$contributionId}")
            ->assertOk()
            ->assertJsonPath('message', 'Contribution deleted.')
            ->assertJsonPath('goal.current_amount', '0.00')
            ->assertJsonPath('goal.status', 'active')
            ->assertJsonPath('goal.progress_percentage', '0.00');
    }

    public function test_user_cannot_delete_another_users_contribution(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $goal = SavingsGoal::factory()->for($other)->create();
        $contribution = SavingsContribution::factory()->for($goal, 'goal')->create();

        $this->actingAs($user)
            ->deleteJson("/api/v1/savings-goals/{$goal->id}/contributions/{$contribution->id}")
            ->assertNotFound();
    }

    public function test_target_cannot_drop_below_saved_amount(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create([
            'target_amount' => '500.00',
            'current_amount' => '200.00',
        ]);
        SavingsContribution::factory()->for($goal, 'goal')->create(['amount' => '200.00']);

        $this->actingAs($user)
            ->putJson("/api/v1/savings-goals/{$goal->id}", [
                'target_amount' => '100.00',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['target_amount']);
    }

    public function test_invalid_amounts_are_rejected(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/v1/savings-goals', [
                'name' => 'Invalid',
                'target_amount' => '0',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['target_amount']);
    }

    public function test_second_contribution_cannot_push_total_over_target(): void
    {
        $user = User::factory()->create();
        $goal = SavingsGoal::factory()->for($user)->create([
            'target_amount' => '100.00',
        ]);

        $this->actingAs($user)
            ->postJson("/api/v1/savings-goals/{$goal->id}/contributions", [
                'amount' => '60.00',
                'contribution_date' => '2026-12-01',
            ])
            ->assertCreated();

        $this->actingAs($user)
            ->postJson("/api/v1/savings-goals/{$goal->id}/contributions", [
                'amount' => '60.00',
                'contribution_date' => '2026-12-02',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['amount']);

        $this->assertDatabaseHas('savings_goals', [
            'id' => $goal->id,
            'current_amount' => '60.00',
        ]);
    }

    public function test_guest_cannot_access_savings_goals(): void
    {
        $this->getJson('/api/v1/savings-goals')->assertUnauthorized();
        $this->postJson('/api/v1/savings-goals', [])->assertUnauthorized();
    }
}
