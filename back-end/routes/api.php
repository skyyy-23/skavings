<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BudgetController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\SavingsContributionController;
use App\Http\Controllers\SavingsGoalController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\TransferController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:6,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:6,1');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/dashboard/overview', [DashboardController::class, 'overview']);

    Route::get('/accounts', [AccountController::class, 'index']);
    Route::post('/accounts', [AccountController::class, 'store']);
    Route::get('/accounts/{account}', [AccountController::class, 'show']);
    Route::put('/accounts/{account}', [AccountController::class, 'update']);
    Route::patch('/accounts/{account}/archive', [AccountController::class, 'archive']);

    Route::get('/categories', [CategoryController::class, 'index']);
    Route::post('/categories', [CategoryController::class, 'store']);
    Route::put('/categories/{category}', [CategoryController::class, 'update']);
    Route::patch('/categories/{category}/archive', [CategoryController::class, 'archive']);

    Route::get('/transactions', [TransactionController::class, 'index']);
    Route::post('/transactions', [TransactionController::class, 'store']);
    Route::get('/transactions/{transaction}', [TransactionController::class, 'show']);
    Route::put('/transactions/{transaction}', [TransactionController::class, 'update']);
    Route::delete('/transactions/{transaction}', [TransactionController::class, 'destroy']);

    Route::get('/budgets/overview', [BudgetController::class, 'overview']);
    Route::get('/budgets', [BudgetController::class, 'index']);
    Route::post('/budgets', [BudgetController::class, 'store']);
    Route::get('/budgets/{budget}', [BudgetController::class, 'show']);
    Route::put('/budgets/{budget}', [BudgetController::class, 'update']);
    Route::delete('/budgets/{budget}', [BudgetController::class, 'destroy']);

    Route::get('/savings-goals', [SavingsGoalController::class, 'index']);
    Route::post('/savings-goals', [SavingsGoalController::class, 'store']);
    Route::get('/savings-goals/{savings_goal}', [SavingsGoalController::class, 'show']);
    Route::put('/savings-goals/{savings_goal}', [SavingsGoalController::class, 'update']);
    Route::delete('/savings-goals/{savings_goal}', [SavingsGoalController::class, 'destroy']);
    Route::patch('/savings-goals/{savings_goal}/reopen', [SavingsGoalController::class, 'reopen']);
    Route::get('/savings-goals/{savings_goal}/contributions', [SavingsContributionController::class, 'index']);
    Route::post('/savings-goals/{savings_goal}/contributions', [SavingsContributionController::class, 'store']);
    Route::get('/savings-goals/{savings_goal}/contributions/{savings_contribution}', [SavingsContributionController::class, 'show']);
    Route::delete('/savings-goals/{savings_goal}/contributions/{savings_contribution}', [SavingsContributionController::class, 'destroy']);

    Route::get('/transfers/summary', [TransferController::class, 'summary']);
    Route::get('/transfers', [TransferController::class, 'index']);
    Route::post('/transfers', [TransferController::class, 'store']);
    Route::get('/transfers/{transfer}', [TransferController::class, 'show']);
    Route::post('/transfers/{transfer}/reverse', [TransferController::class, 'reverse']);
});
