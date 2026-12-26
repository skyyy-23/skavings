<?php

namespace App\Policies;

use App\Models\SavingsContribution;
use App\Models\User;

class SavingsContributionPolicy
{
    public function view(User $user, SavingsContribution $savingsContribution): bool
    {
        return $savingsContribution->goal?->user_id === $user->id;
    }

    public function delete(User $user, SavingsContribution $savingsContribution): bool
    {
        return $savingsContribution->goal?->user_id === $user->id;
    }
}
