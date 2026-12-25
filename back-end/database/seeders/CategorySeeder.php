<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * @var list<array{name: string, type: string, icon: string, color: string}>
     */
    public const DEFAULTS = [
        ['name' => 'Food & Dining', 'type' => 'expense', 'icon' => 'utensils', 'color' => '#C24141'],
        ['name' => 'Transportation', 'type' => 'expense', 'icon' => 'bus', 'color' => '#102B36'],
        ['name' => 'Bills & Utilities', 'type' => 'expense', 'icon' => 'receipt', 'color' => '#5B7178'],
        ['name' => 'Shopping', 'type' => 'expense', 'icon' => 'shopping-bag', 'color' => '#8AA0A6'],
        ['name' => 'Health', 'type' => 'expense', 'icon' => 'heart-pulse', 'color' => '#C24141'],
        ['name' => 'Education', 'type' => 'expense', 'icon' => 'graduation-cap', 'color' => '#102B36'],
        ['name' => 'Entertainment', 'type' => 'expense', 'icon' => 'clapperboard', 'color' => '#36B887'],
        ['name' => 'Personal Care', 'type' => 'expense', 'icon' => 'sparkles', 'color' => '#36B887'],
        ['name' => 'Family', 'type' => 'expense', 'icon' => 'users', 'color' => '#5B7178'],
        ['name' => 'Others', 'type' => 'expense', 'icon' => 'ellipsis', 'color' => '#8AA0A6'],
        ['name' => 'Salary', 'type' => 'income', 'icon' => 'wallet', 'color' => '#36B887'],
        ['name' => 'Freelance', 'type' => 'income', 'icon' => 'briefcase', 'color' => '#102B36'],
        ['name' => 'Business', 'type' => 'income', 'icon' => 'building-2', 'color' => '#102B36'],
        ['name' => 'Allowance', 'type' => 'income', 'icon' => 'banknote', 'color' => '#36B887'],
        ['name' => 'Investment Returns', 'type' => 'income', 'icon' => 'trending-up', 'color' => '#36B887'],
        ['name' => 'Gifts', 'type' => 'income', 'icon' => 'gift', 'color' => '#5B7178'],
        ['name' => 'Others', 'type' => 'income', 'icon' => 'ellipsis', 'color' => '#8AA0A6'],
    ];

    public function run(): void
    {
        foreach (self::DEFAULTS as $category) {
            Category::query()->updateOrCreate(
                [
                    'user_id' => null,
                    'name' => $category['name'],
                    'type' => $category['type'],
                ],
                [
                    'icon' => $category['icon'],
                    'color' => $category['color'],
                    'is_active' => true,
                ],
            );
        }
    }
}
