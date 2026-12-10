<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;

class SupabaseStorageService
{
    public static function isConfigured(): bool
    {
        return !empty(env('SUPABASE_SERVICE_ROLE_KEY'));
    }

    /**
     * Upload an image file to Supabase Storage public bucket
     * and return its public URL.
     */
    public static function uploadImage(
        UploadedFile $file,
        string $objectPath,
        bool $upsert = true
    ): string
    {
        $baseUrl = rtrim((string) env('SUPABASE_URL', 'https://ydwpnrbhlycsiubskxdh.supabase.co'), '/');
        $serviceKey = (string) env('SUPABASE_SERVICE_ROLE_KEY', '');
        $bucket = (string) env('SUPABASE_STORAGE_BUCKET', 'media');

        if ($serviceKey === '') {
            throw new \RuntimeException('SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server.');
        }

        $cleanPath = ltrim($objectPath, '/');
        $mime = $file->getMimeType() ?: 'application/octet-stream';
        $binary = file_get_contents($file->getRealPath());

        $response = Http::timeout(20)
            ->withHeaders([
                'Authorization' => 'Bearer ' . $serviceKey,
                'apikey' => $serviceKey,
                'x-upsert' => $upsert ? 'true' : 'false',
            ])
            ->withBody($binary, $mime)
            ->post("{$baseUrl}/storage/v1/object/{$bucket}/{$cleanPath}");

        if (!$response->successful()) {
            throw new \RuntimeException('Gagal unggah ke Supabase Storage (' . $response->status() . '): ' . $response->body());
        }

        return "{$baseUrl}/storage/v1/object/public/{$bucket}/{$cleanPath}";
    }
}
