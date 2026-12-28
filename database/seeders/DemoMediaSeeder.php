<?php

namespace Database\Seeders;
use App\Models\Media;
use Illuminate\Database\Seeder;

class DemoMediaSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['Horizon Senja', 'Movie', 'Adventure'],
            ['Orbit Terakhir', 'Series', 'Sci-Fi'],
            ['Catatan Hujan', 'Movie', 'Drama'],
            ['Peta Bintang', 'Anime', 'Fantasy'],
            ['Jejak Samudra', 'Documentary', 'Nature'],
            ['Ruang Tengah Malam', 'Series', 'Mystery'],
        ] as [$title, $type, $genre]) {
            Media::firstOrCreate(['title' => $title], ['type' => $type, 'genre' => $genre]);
        }
    }
}
