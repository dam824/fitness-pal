<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AccountController extends Controller
{
    public function session(Request $request)
    {
        $user = $request->user();
        $first = ! $user && ! User::query()->exists();

        return response()->json([
            'csrf' => csrf_token(),
            'first' => $first,
            'needsCode' => ! $first || (bool) config('elan.setup'),
            'user' => $user ? ['id' => $user->public_id, 'email' => $user->email, 'name' => $user->name, 'owner' => (bool) $user->owner] : null,
        ])->header('Cache-Control', 'private, no-store');
    }

    public function register(Request $request)
    {
        abort_if($request->user(), 409);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:24'],
            'email' => ['required', 'email:rfc', 'max:254'],
            'password' => ['required', 'string', 'min:12', 'max:128'],
            'code' => ['nullable', 'string', 'max:80'],
        ]);
        $user = DB::transaction(function () use ($data) {
            $code = $data['code'] ?? '';
            $setup = DB::table('invitations')->where('digest', 'setup')->lockForUpdate()->first();
            $first = $setup && ! User::query()->exists();
            if ($first) {
                if (config('elan.setup') && ! hash_equals(config('elan.setup'), $code)) {
                    throw ValidationException::withMessages(['code' => 'Code d’installation incorrect.']);
                }
                DB::table('invitations')->where('digest', 'setup')->delete();
            } else {
                $used = DB::table('invitations')->where('digest', hash('sha256', $code))->where('expires_at', '>', now())->delete();
                if (! $used) {
                    throw ValidationException::withMessages(['code' => 'Invitation incorrecte ou expirée.']);
                }
            }
            $email = Str::lower($data['email']);
            if (User::where('email', $email)->exists()) {
                throw ValidationException::withMessages(['email' => 'Cette adresse est déjà utilisée.']);
            }
            $user = new User(['name' => $data['name'], 'email' => $email, 'password' => $data['password']]);
            $user->public_id = (string) Str::uuid();
            $user->owner = $first;
            $user->save();
            DB::table('journals')->insert(['user_id' => $user->id, 'created_at' => now(), 'updated_at' => now()]);

            return $user;
        });
        Auth::login($user);
        $request->session()->regenerate();
        $request->session()->put('personal', $request->boolean('personal'));

        return $this->session($request);
    }

    public function login(Request $request)
    {
        abort_if($request->user(), 409);
        $data = $request->validate(['email' => 'required|string|max:254', 'password' => 'required|string|max:128']);
        if (! Auth::attempt(['email' => Str::lower($data['email']), 'password' => $data['password']])) {
            throw ValidationException::withMessages(['email' => 'Adresse ou mot de passe incorrect.']);
        }
        $request->session()->regenerate();
        $request->session()->put('personal', $request->boolean('personal'));

        return $this->session($request);
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return $this->session($request);
    }

    public function invite(Request $request)
    {
        abort_unless($request->user()->owner, 403);
        $code = Str::random(24);
        DB::table('invitations')->where('expires_at', '<=', now())->delete();
        DB::table('invitations')->insert(['digest' => hash('sha256', $code), 'expires_at' => now()->addHours(48)]);

        return response()->json(['code' => $code])->header('Cache-Control', 'no-store');
    }

    public function password(Request $request)
    {
        $request->validate(['current' => ['required', 'current_password'], 'password' => 'required|string|min:12|max:128']);
        $user = $request->user();
        $user->password = $request->password;
        $user->save();
        DB::table('sessions')->where('user_id', $user->id)->where('id', '!=', $request->session()->getId())->delete();
        $request->session()->regenerate();

        return $this->session($request);
    }
}
