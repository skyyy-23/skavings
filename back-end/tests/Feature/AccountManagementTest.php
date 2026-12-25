<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CategorySeeder::class);
    }

    public function test_user_can_create_account(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->postJson('/api/v1/accounts', [
            'name' => 'Everyday Cash',
            'type' => 'cash',
            'opening_balance' => '150.50',
            'description' => 'Wallet',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.name', 'Everyday Cash')
            ->assertJsonPath('data.type', 'cash')
            ->assertJsonPath('data.opening_balance', '150.50')
            ->assertJsonPath('data.current_balance', '150.50')
            ->assertJsonPath('data.currency', 'PHP')
            ->assertJsonPath('data.is_active', true);

        $this->assertDatabaseHas('accounts', [
            'user_id' => $user->id,
            'name' => 'Everyday Cash',
        ]);
    }

    public function test_user_can_update_account(): void
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create([
            'name' => 'Old Name',
            'opening_balance' => '10.00',
        ]);

        $this->actingAs($user)
            ->putJson("/api/v1/accounts/{$account->id}", [
                'name' => 'New Name',
                'opening_balance' => '25.00',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.opening_balance', '25.00')
            ->assertJsonPath('data.current_balance', '25.00');
    }

    public function test_user_can_archive_account(): void
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();

        $this->actingAs($user)
            ->patchJson("/api/v1/accounts/{$account->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->actingAs($user)
            ->getJson('/api/v1/accounts')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($user)
            ->getJson('/api/v1/accounts?include_archived=1')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_account_balance_is_calculated_from_transactions(): void
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create([
            'opening_balance' => '100.00',
        ]);
        $incomeCategory = Category::query()->where('type', 'income')->whereNull('user_id')->first();
        $expenseCategory = Category::query()->where('type', 'expense')->whereNull('user_id')->first();

        Transaction::factory()->for($user)->create([
            'account_id' => $account->id,
            'category_id' => $incomeCategory->id,
            'type' => 'income',
            'amount' => '40.25',
        ]);
        Transaction::factory()->for($user)->create([
            'account_id' => $account->id,
            'category_id' => $expenseCategory->id,
            'type' => 'expense',
            'amount' => '15.10',
        ]);

        $this->actingAs($user)
            ->getJson("/api/v1/accounts/{$account->id}")
            ->assertOk()
            ->assertJsonPath('data.current_balance', '125.15');
    }

    public function test_user_cannot_access_another_users_account(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $account = Account::factory()->for($owner)->create();

        $this->actingAs($intruder)
            ->getJson("/api/v1/accounts/{$account->id}")
            ->assertNotFound();

        $this->actingAs($intruder)
            ->putJson("/api/v1/accounts/{$account->id}", ['name' => 'Hacked'])
            ->assertNotFound();

        $this->actingAs($intruder)
            ->patchJson("/api/v1/accounts/{$account->id}/archive")
            ->assertNotFound();
    }
}
