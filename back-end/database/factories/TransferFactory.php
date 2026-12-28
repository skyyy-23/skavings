<?php

namespace Database\Factories;

use App\Models\Account;
use App\Models\Transfer;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Transfer>
 */
class TransferFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'from_account_id' => Account::factory(),
            'to_account_id' => Account::factory(),
            'amount' => '50.00',
            'description' => fake()->sentence(3),
            'transfer_date' => now(),
            'status' => 'completed',
            'reference_number' => 'TRF-'.Str::upper(Str::random(10)),
            'idempotency_key' => null,
            'reversed_at' => null,
        ];
    }
}
