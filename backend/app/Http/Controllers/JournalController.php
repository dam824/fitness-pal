<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class JournalController extends Controller
{
    private function journal(Request $request)
    {
        $user = $request->user();
        abort_unless($user->public_id === $request->header('X-Elan-Account'), 403);

        return DB::table('journals')->where('user_id', $user->id);
    }

    public function show(Request $request)
    {
        $row = $this->journal($request)->firstOrFail();
        $cached = (string) $row->revision === $request->query('since');

        return response()->json(['revision' => $row->revision, 'unchanged' => $cached, 'document' => $cached ? null : $row->document])
            ->header('Cache-Control', 'private, no-store');
    }

    public function update(Request $request)
    {
        $query = $this->journal($request);
        $data = $request->validate(['revision' => 'required|integer|min:0', 'document' => 'required|string|json']);
        // Garder le JSON d'origine pour distinguer les dictionnaires vides des listes.
        abort_if(strlen($data['document']) > 2000000, 413);
        $payload = json_decode($data['document'], true);
        abort_unless(is_array($payload), 422);
        Validator::make($payload, [
            'version' => 'required|integer|in:3',
            'elan' => 'required|array',
            'elan.name' => 'required|string|max:24',
            'elan.age' => 'required|numeric|between:18,110',
            'elan.height' => 'required|numeric|between:100,250',
            'elan.base' => 'required|numeric|between:25,350',
            'elan.goal' => 'required|numeric|between:25,350',
            'elan.objective' => 'required|in:balance,fat,strength,endurance',
            'elan.activity' => 'required|in:low,moderate,high',
            'elan.sex' => 'required|in:female,male,unspecified',
            'elan.cycles' => 'required|array|list|max:500',
            'elan.cycles.*.start' => 'required|date_format:Y-m-d',
            'elan.cycles.*.weeks' => 'sometimes|integer|between:1,8',
            'elan.cycles.*.assessment' => 'sometimes|array:objective,frequency,push,stamina,weight|required_array_keys:objective,frequency,push,stamina,weight',
            'elan.cycles.*.assessment.objective' => 'sometimes|in:balance,fat,strength,endurance',
            'elan.cycles.*.assessment.frequency' => 'sometimes|integer|between:0,2',
            'elan.cycles.*.assessment.push' => 'sometimes|integer|between:0,2',
            'elan.cycles.*.assessment.stamina' => 'sometimes|integer|between:0,2',
            'elan.cycles.*.assessment.weight' => 'sometimes|boolean',
            'elan.cycles.*.food.start' => 'sometimes|date_format:Y-m-d',
            'elan.cycles.*.food.weeks' => 'sometimes|integer|between:1,8',
            'elan.cycles.*.kinds' => 'required|array|list|size:56',
            'elan.cycles.*.logs' => 'present|array|max:56',
            'elan.cycles.*.box' => 'present|array',
            'elan.cycles.*.food' => 'present|array',
        ])->validate();
        $revision = (int) $data['revision'];
        $changed = $query->where('revision', $revision)->update(['revision' => $revision + 1, 'document' => $data['document'], 'updated_at' => now()]);
        if (! $changed) {
            return response()->json(['message' => 'Journal modifié ailleurs.'], 409);
        }

        return response()->json(['revision' => $revision + 1])->header('Cache-Control', 'no-store');
    }
}
