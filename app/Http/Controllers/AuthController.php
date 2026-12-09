<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string|min:6',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $credentials = $request->only('email', 'password');

        if (!$token = auth('api')->attempt($credentials)) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau password salah',
            ], 401);
        }

        return $this->respondWithToken($token);
    }

    /**
     * Login Kasir menggunakan Kode Unik (KSR-xxxx) sesuai RF-01.1 & RF-03.1
     */
    public function cashierLogin(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'code' => ['required', 'string', 'regex:/^[A-Za-z]{3}-\d{4}$/'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Format kode kasir tidak valid (contoh: KSR-8492)',
                'errors' => $validator->errors(),
            ], 422);
        }

        $code = strtoupper(trim($request->code));
        $user = User::where('cashier_code', $code)
            ->whereIn('role', ['kasir', 'admin'])
            ->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Kode unik kasir tidak ditemukan.',
            ], 401);
        }

        $token = auth('api')->login($user);

        return $this->respondWithToken($token);
    }

    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:100',
            'email' => 'required|email|unique:users,email',
            'phone' => 'nullable|string|max:30',
            'password' => 'required|string|min:6|confirmed',
            'role' => 'nullable|in:admin,kasir',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
            'role' => $request->input('role', 'admin'),
        ]);

        $token = auth('api')->login($user);

        return $this->respondWithToken($token);
    }

    /**
     * Kirim Kode OTP 6 Digit ke Email Admin untuk Reset Kata Sandi
     */
    public function sendResetCode(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Masukkan alamat email yang valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->email));
        $user = User::where('email', $email)->where('role', 'admin')->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Email admin tidak ditemukan.',
            ], 404);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $expiresAt = Carbon::now()->addMinutes(10);

        DB::table('password_reset_codes')->where('email', $email)->delete();
        DB::table('password_reset_codes')->insert([
            'email' => $email,
            'code' => $code,
            'expires_at' => $expiresAt,
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ]);

        $mailSent = false;
        try {
            Mail::raw(
                "Halo {$user->name},\n\nKode verifikasi reset kata sandi Admin KasirCuci Anda adalah:\n\n{$code}\n\nKode ini berlaku selama 10 menit. Salin kode di atas dan tempelkan pada pop-up Reset Kata Sandi.\n\nAbaikan email ini jika Anda tidak meminta reset kata sandi.",
                function ($msg) use ($email) {
                    $msg->to($email)->subject('Kode Verifikasi Reset Kata Sandi — KasirCuci');
                }
            );
            $mailSent = config('mail.default') !== 'log';
        } catch (\Throwable $e) {
            Log::warning('Gagal mengirim email reset password: ' . $e->getMessage());
        }

        $response = [
            'success' => true,
            'message' => 'Kode verifikasi 6 digit telah dikirim ke email ' . $email . '. Berlaku 10 menit.',
            'expires_in_minutes' => 10,
        ];

        if (!$mailSent && config('app.debug')) {
            $response['debug_code'] = $code;
        }

        return response()->json($response);
    }

    /**
     * Reset Kata Sandi Admin menggunakan Email + Kode OTP 6 Digit
     */
    public function resetPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'code' => 'required|string|size:6',
            'password' => 'required|string|min:6|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Data reset kata sandi belum valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->email));
        $code = trim($request->code);

        $record = DB::table('password_reset_codes')
            ->where('email', $email)
            ->where('code', $code)
            ->where('expires_at', '>=', Carbon::now())
            ->first();

        if (!$record) {
            return response()->json([
                'success' => false,
                'message' => 'Kode verifikasi salah atau sudah kedaluwarsa. Silakan kirim ulang kode.',
            ], 422);
        }

        $user = User::where('email', $email)->where('role', 'admin')->first();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Akun admin tidak ditemukan.',
            ], 404);
        }

        $user->password = Hash::make($request->password);
        $user->save();

        DB::table('password_reset_codes')->where('email', $email)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.',
        ]);
    }

    public function me()
    {
        return response()->json([
            'success' => true,
            'data' => auth('api')->user(),
        ]);
    }

    public function logout()
    {
        // Parameter true = paksa token JWT masuk blacklist permanen di server
        auth('api')->logout(true);

        return response()->json([
            'success' => true,
            'message' => 'Berhasil logout dan sesi telah dihancurkan di server',
        ])
            ->withoutCookie('kasircuci_token')
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    public function refresh()
    {
        return $this->respondWithToken(auth('api')->refresh());
    }

        protected function respondWithToken($token)
    {
        $user = auth('api')->user();

        return response()->json([
            'success' => true,
            'access_token' => $token,
            'token_type' => 'bearer',
            'expires_in' => auth('api')->factory()->getTTL() * 60,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'cashier_code' => $user->cashier_code,
            ],
        ])->cookie(
            'kasircuci_token',
            $token,
            15,
            '/',
            null,
            app()->environment('production'),
            true
        );
    }
}
