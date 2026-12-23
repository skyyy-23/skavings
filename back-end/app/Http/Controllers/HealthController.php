<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $databaseAvailable = $this->databaseIsAvailable();

        return response()->json([
            'status' => $databaseAvailable ? 'ok' : 'error',
            'service' => 'skavings-api',
            'database' => $databaseAvailable ? 'connected' : 'unavailable',
            'timestamp' => now()->toIso8601String(),
        ], $databaseAvailable ? 200 : 503);
    }

    private function databaseIsAvailable(): bool
    {
        try {
            DB::connection()->getPdo();
            DB::select('select 1');

            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
