<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthCheckTest extends TestCase
{
    public function test_health_endpoint_reports_api_and_database_status(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('service', 'skavings-api')
            ->assertJsonPath('database', 'connected')
            ->assertJsonStructure([
                'status',
                'service',
                'database',
                'timestamp',
            ]);
    }
}
