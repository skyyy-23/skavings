<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CategorySeeder::class);
    }

    public function test_user_can_create_income_transaction(): void
    {
        [$user, $account, $incomeCategory] = $this->financeFixtures();

        $this->actingAs($user)
            ->postJson('/api/v1/transactions', [
                'account_id' => $account->id,
                'category_id' => $incomeCategory->id,
                'type' => 'income',
                'amount' => '200.00',
                'description' => 'Payday',
                'transaction_date' => '2026-12-01',
                'user_id' => 999,
            ])
            ->assertCreated()
            ->assertJsonPath('data.type', 'income')
            ->assertJsonPath('data.amount', '200.00')
            ->assertJsonPath('data.account.name', $account->name);

        $this->assertDatabaseHas('transactions', [
            'user_id' => $user->id,
            'amount' => '200.00',
        ]);

        $this->actingAs($user)
            ->getJson("/api/v1/accounts/{$account->id}")
            ->assertJsonPath('data.current_balance', '300.00');
    }

    public function test_user_can_create_expense_transaction(): void
    {
        [$user, $account, , $expenseCategory] = $this->financeFixtures();

        $this->actingAs($user)
            ->postJson('/api/v1/transactions', [
                'account_id' => $account->id,
                'category_id' => $expenseCategory->id,
                'type' => 'expense',
                'amount' => '35.50',
                'transaction_date' => '2026-12-02',
            ])
            ->assertCreated()
            ->assertJsonPath('data.type', 'expense')
            ->assertJsonPath('data.amount', '35.50');

        $this->actingAs($user)
            ->getJson("/api/v1/accounts/{$account->id}")
            ->assertJsonPath('data.current_balance', '64.50');
    }

    public function test_user_can_update_transaction_and_balance_recalculates(): void
    {
        [$user, $account, , $expenseCategory] = $this->financeFixtures();
        $transaction = Transaction::factory()->for($user)->create([
            'account_id' => $account->id,
            'category_id' => $expenseCategory->id,
            'type' => 'expense',
            'amount' => '20.00',
        ]);

        $this->actingAs($user)
            ->putJson("/api/v1/transactions/{$transaction->id}", [
                'amount' => '50.00',
                'description' => 'Updated expense',
            ])
            ->assertOk()
            ->assertJsonPath('data.amount', '50.00')
            ->assertJsonPath('data.description', 'Updated expense');

        $this->actingAs($user)
            ->getJson("/api/v1/accounts/{$account->id}")
            ->assertJsonPath('data.current_balance', '50.00');
    }

    public function test_user_can_delete_transaction_and_balance_recalculates(): void
    {
        [$user, $account, $incomeCategory] = $this->financeFixtures();
        $transaction = Transaction::factory()->for($user)->income()->create([
            'account_id' => $account->id,
            'category_id' => $incomeCategory->id,
            'amount' => '25.00',
        ]);

        $this->actingAs($user)
            ->deleteJson("/api/v1/transactions/{$transaction->id}")
            ->assertOk();

        $this->assertDatabaseMissing('transactions', ['id' => $transaction->id]);

        $this->actingAs($user)
            ->getJson("/api/v1/accounts/{$account->id}")
            ->assertJsonPath('data.current_balance', '100.00');
    }

    public function test_amount_must_be_greater_than_zero(): void
    {
        [$user, $account, , $expenseCategory] = $this->financeFixtures();

        $this->actingAs($user)
            ->postJson('/api/v1/transactions', [
                'account_id' => $account->id,
                'category_id' => $expenseCategory->id,
                'type' => 'expense',
                'amount' => '0',
                'transaction_date' => '2026-12-02',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['amount']);
    }

    public function test_category_type_must_match_transaction_type(): void
    {
        [$user, $account, $incomeCategory] = $this->financeFixtures();

        $this->actingAs($user)
            ->postJson('/api/v1/transactions', [
                'account_id' => $account->id,
                'category_id' => $incomeCategory->id,
                'type' => 'expense',
                'amount' => '10.00',
                'transaction_date' => '2026-12-02',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['category_id']);
    }

    public function test_user_cannot_access_another_users_transaction(): void
    {
        [$owner, $account, , $expenseCategory] = $this->financeFixtures();
        $intruder = User::factory()->create();
        $transaction = Transaction::factory()->for($owner)->create([
            'account_id' => $account->id,
            'category_id' => $expenseCategory->id,
            'type' => 'expense',
            'amount' => '12.00',
        ]);

        $this->actingAs($intruder)
            ->getJson("/api/v1/transactions/{$transaction->id}")
            ->assertNotFound();

        $this->actingAs($intruder)
            ->putJson("/api/v1/transactions/{$transaction->id}", ['amount' => '1.00'])
            ->assertNotFound();

        $this->actingAs($intruder)
            ->deleteJson("/api/v1/transactions/{$transaction->id}")
            ->assertNotFound();
    }

    public function test_archived_account_cannot_receive_new_transactions(): void
    {
        [$user, $account, , $expenseCategory] = $this->financeFixtures();
        $account->update(['is_active' => false]);

        $this->actingAs($user)
            ->postJson('/api/v1/transactions', [
                'account_id' => $account->id,
                'category_id' => $expenseCategory->id,
                'type' => 'expense',
                'amount' => '10.00',
                'transaction_date' => '2026-12-02',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['account_id']);
    }

    public function test_transactions_can_be_filtered_and_searched(): void
    {
        [$user, $account, $incomeCategory, $expenseCategory] = $this->financeFixtures();

        Transaction::factory()->for($user)->create([
            'account_id' => $account->id,
            'category_id' => $incomeCategory->id,
            'type' => 'income',
            'amount' => '80.00',
            'description' => 'December salary',
            'transaction_date' => '2026-12-01',
        ]);
        Transaction::factory()->for($user)->create([
            'account_id' => $account->id,
            'category_id' => $expenseCategory->id,
            'type' => 'expense',
            'amount' => '18.00',
            'description' => 'Lunch with team',
            'transaction_date' => '2026-12-05',
        ]);

        $this->actingAs($user)
            ->getJson('/api/v1/transactions?type=expense&search=Lunch&sort=asc')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.description', 'Lunch with team');
    }

    /**
     * @return array{0: User, 1: Account, 2: Category, 3: Category}
     */
    private function financeFixtures(): array
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create([
            'opening_balance' => '100.00',
        ]);
        $incomeCategory = Category::query()->whereNull('user_id')->where('type', 'income')->where('name', 'Salary')->first();
        $expenseCategory = Category::query()->whereNull('user_id')->where('type', 'expense')->where('name', 'Food & Dining')->first();

        return [$user, $account, $incomeCategory, $expenseCategory];
    }
}
