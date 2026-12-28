<?php

namespace App\Http\Controllers\Api;

use App\Enums\CollectionStatus;
use Illuminate\Validation\Rule;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Controllers\Controller;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class MediaController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        //
        $query = Media::with('users');

        if ($request->filled('title')) {
            $query->where('title', 'like', '%' . $request->input('title') . '%');
        }

        $media = $query->get();

        return MediaResource::collection($media);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreMediaRequest $request)
    {
        // TODO 5: Simpan thumbnail tervalidasi pada disk public dan catat path-nya.
        $data = $request->validated();
        unset($data['thumbnail']);

        if ($request->hasFile('thumbnail')) {
            $path = $request->file('thumbnail')->store('media-thumbnails', 'public');

            if ($path === false) {
                throw new RuntimeException('Gagal menyimpan thumbnail.');
            }

            $data['thumbnail_path'] = $path;
        }

        $media = Media::create($data);

        return (new MediaResource($media))
            ->additional([
                'message' => 'Media berhasil ditambahkan',
            ])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $media)
    {
        //
        $media = Media::with('users')->findOrFail($media);

        return (new MediaResource($media))
            ->additional([
                'message' => 'Detail media',
            ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateMediaRequest $request, string $media)
    {
        $media = Media::findOrFail($media);
        $data = $request->validated();
        unset($data['thumbnail']);
        $oldThumbnail = $media->thumbnail_path;

        if ($request->hasFile('thumbnail')) {
            $path = $request->file('thumbnail')->store('media-thumbnails', 'public');

            if ($path === false) {
                throw new RuntimeException('Gagal menyimpan thumbnail.');
            }

            $data['thumbnail_path'] = $path;
        }

        $media->update($data);

        if (isset($data['thumbnail_path']) && $oldThumbnail !== null) {
            Storage::disk('public')->delete($oldThumbnail);
        }

        $media->load('users');

        return (new MediaResource($media))
            ->additional([
                'message' => 'Media berhasil diperbarui',
            ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $media = Media::findOrFail($id);
        $thumbnail = $media->thumbnail_path;
        $media->delete();

        if ($thumbnail !== null) {
            Storage::disk('public')->delete($thumbnail);
        }

        return response()->json([
            'message' => 'Media berhasil dihapus'
        ], 200);
    }

    public function userMedia(Request $request, User $user)
    {
        $this->authorizeCollectionOwner($request, $user);

        $validated = $request->validate([
            'status' => ['sometimes', 'required', Rule::enum(CollectionStatus::class)],
        ]);

        // Filter pada query relasi (database), bukan di browser.
        $query = $user->media()->with('users');
        if (isset($validated['status'])) {
            $query->wherePivot('status', $validated['status']);
        }
        $media = $query->get();

        return MediaResource::collection($media);
    }

    public function attachMedia(Request $request, User $user, Media $media)
    {
        $this->authorizeCollectionOwner($request, $user);

        $alreadyExists = $user->media()
            ->whereKey($media->getKey())
            ->exists();

        if ($alreadyExists) {
            return response()->json([
                'message' => 'Media sudah ada pada koleksi pengguna.',
            ], 409);
        }

        // Status ditentukan backend. Input status dari client tidak digunakan.
        $user->media()->attach($media->getKey(), [
            'status' => CollectionStatus::PLANNED->value,
        ]);
        $media = $user->media()->with('users')->whereKey($media->getKey())->firstOrFail();

        return (new MediaResource($media))
            ->additional([
                'message' => 'Media berhasil ditambahkan ke koleksi pengguna.',
            ]);
    }

    public function updateCollectionStatus(Request $request, User $user, Media $media)
    {
        // Cek pemilik sebelum validasi atau perubahan data.
        $this->authorizeCollectionOwner($request, $user);
        $validated = $request->validate([
            'status' => ['required', Rule::enum(CollectionStatus::class)],
        ]);

        $relation = $user->media();
        abort_unless($relation->whereKey($media->getKey())->exists(), 404,
            'Media tidak ditemukan dalam koleksi pengguna.');

        $user->media()->updateExistingPivot($media->getKey(), [
            'status' => $validated['status'],
        ]);

        $updated = $user->media()->with('users')->whereKey($media->getKey())->firstOrFail();
        return (new MediaResource($updated))->additional([
            'message' => 'Status koleksi berhasil diperbarui.',
        ]);
    }

    public function detachMedia(Request $request, User $user, Media $media)
    {
        $this->authorizeCollectionOwner($request, $user);

        $exists = $user->media()
            ->whereKey($media->getKey())
            ->exists();

        if (!$exists) {
            return response()->json([
                'message' => 'Media tidak ditemukan dalam koleksi pengguna.',
            ], 404);
        }

        $user->media()->detach($media->getKey());

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi pengguna.',
        ]);
    }

    private function authorizeCollectionOwner(Request $request, User $user): void
    {
        abort_unless($request->user()->is($user), 403, 'Koleksi hanya dapat diakses oleh pemiliknya.');
    }
}
