<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    private function registration(string $email, string $code = ''): array
    {
        return ['name' => 'Essai', 'email' => $email, 'password' => 'mot-de-passe-de-test', 'code' => $code];
    }

    public function test_private_accounts_invitation_and_reset(): void
    {
        config(['elan.setup' => 'installation']);
        $this->getJson('/api/journal')->assertUnauthorized();
        $this->postJson('/api/register', $this->registration('test@example.net'))->assertUnprocessable();
        $this->postJson('/api/register', $this->registration('test@example.net', 'installation'))->assertOk()->assertJsonPath('user.owner', true);
        $code = $this->postJson('/api/invite')->assertOk()->json('code');
        $this->postJson('/api/logout')->assertOk();
        $this->postJson('/api/register', $this->registration('b@example.net'))->assertUnprocessable();
        $this->postJson('/api/register', $this->registration('b@example.net', $code))->assertOk()->assertJsonPath('user.owner', false);
        $this->postJson('/api/invite')->assertForbidden();
        $this->postJson('/api/logout');
        $this->postJson('/api/register', $this->registration('c@example.net', $code))->assertUnprocessable();
        $this->postJson('/api/login', ['email' => 'B@example.net', 'password' => 'mot-de-passe-de-test'])->assertOk();
        $this->postJson('/api/password', ['current' => 'mot-de-passe-de-test', 'password' => 'nouveau-mot-de-passe'])->assertOk();
    }

    public function test_journal_writes_do_not_use_invitation_quota(): void
    {
        $id = $this->postJson('/api/register', $this->registration('quota@example.net'))->json('user.id');
        $headers = ['X-Elan-Account' => $id];
        $document = ['version' => 3, 'elan' => ['name' => 'Lou', 'age' => 30, 'base' => 80, 'height' => 175, 'goal' => 80, 'objective' => 'balance', 'activity' => 'low', 'sex' => 'unspecified',
            'cycles' => [['start' => '2027-01-06', 'weeks' => 2, 'assessment' => ['objective' => 'balance', 'frequency' => 1, 'stamina' => 1, 'push' => 0, 'weight' => false],
                'kinds' => array_fill(0, 56, 'A'), 'box' => [], 'logs' => [], 'food' => ['start' => '2027-01-09', 'weeks' => 3]]]]];
        for ($i = 0; $i < 7; $i++) {
            $this->putJson('/api/journal', ['revision' => $i, 'document' => json_encode($document)], $headers)->assertOk();
        }
        for ($i = 0; $i < 6; $i++) {
            $this->postJson('/api/invite')->assertOk();
        }
        $this->postJson('/api/invite')->assertStatus(429);
        $document['elan']['cycles'][0]['weeks'] = 0;
        $this->putJson('/api/journal', ['revision' => 7, 'document' => json_encode($document)], $headers)->assertUnprocessable();
    }

    public function test_isolation_validation_and_conflict(): void
    {
        $id = $this->postJson('/api/register', $this->registration('test@example.net'))->json('user.id');
        $headers = ['X-Elan-Account' => $id];
        $document = ['version' => 3, 'elan' => ['name' => 'Moi', 'age' => 30, 'base' => 80, 'height' => 175, 'goal' => 80, 'objective' => 'balance', 'activity' => 'low', 'sex' => 'unspecified', 'cycles' => [['start' => '2027-01-01', 'kinds' => array_fill(0, 56, 'A'), 'logs' => [], 'box' => [], 'food' => []]]]];
        $payload = ['revision' => 0, 'document' => json_encode($document)];
        $this->putJson('/api/journal', $payload)->assertForbidden();
        $this->putJson('/api/journal', ['revision' => 0, 'document' => '{}'], $headers)->assertUnprocessable();
        $this->putJson('/api/journal', $payload, $headers)->assertOk()->assertJsonPath('revision', 1);
        $this->putJson('/api/journal', $payload, $headers)->assertConflict();
        $this->getJson('/api/journal', $headers)->assertJsonPath('document', $payload['document']);
        $code = $this->postJson('/api/invite')->json('code');
        $this->postJson('/api/logout');
        $second = $this->postJson('/api/register', $this->registration('b@example.net', $code))->json('user.id');
        $this->putJson('/api/journal', $payload, $headers)->assertForbidden();
        $this->getJson('/api/journal', $headers)->assertForbidden();
        $this->getJson('/api/journal', ['X-Elan-Account' => $second])->assertJsonPath('document', null);
    }
}
