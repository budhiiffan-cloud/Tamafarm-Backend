<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MobileIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_ai_consultation_endpoint_returns_structured_reply(): void
    {
        config(['services.gemini.key' => '']);

        $response = $this->postJson('/api/konsultasi/ai', [
            'prompt' => 'Bagaimana cara kirim lobster hidup?',
            'scan_result' => 'Lobster Segar (96%)',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'data' => ['reply', 'source', 'model'],
            ]);
    }
}
