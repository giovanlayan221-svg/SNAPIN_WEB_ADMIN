#!/usr/bin/env python3
"""Ambil stiker 3D Fluent Emoji (github.com/microsoft/fluentui-emoji, lisensi MIT)
lalu jadikan app/src/main/assets/www/stiker3d.js. Dipanggil otomatis oleh Gradle saat build."""
import base64, json, os, pathlib, subprocess, sys, tempfile

REPO = os.environ.get('STIKER_REPO', 'https://github.com/microsoft/fluentui-emoji.git')
OUT = pathlib.Path(__file__).resolve().parent.parent / 'app/src/main/assets/www/stiker3d.js'
SET = {
 'd3lucu': ['Teddy bear','Ribbon','Rabbit face','Bear','Cat face','Dog face','Panda','Fox','Koala','Hamster','Frog','Unicorn',
            'Penguin','Hatching chick','Front-facing baby chick','Ghost','Alien monster','Balloon','Party popper','Wrapped gift','Crown','Gem stone'],
 'd3alam': ['Cherry blossom','Tulip','Sunflower','Rose','Hibiscus','Blossom','Four leaf clover','Mushroom','Butterfly','Honeybee','Lady beetle',
            'Star','Glowing star','Sparkles','Crescent moon','Cloud','Rainbow','Ringed planet','Fire','Spiral shell','Tropical fish','Dolphin','Spouting whale',
            'Sparkling heart','Two hearts','Heart with ribbon','Red heart','Pink heart','Love letter'],
 'd3makan': ['Strawberry','Cherries','Shortcake','Cupcake','Doughnut','Lollipop','Candy','Bubble tea','Bread','Tomato','Lemon','Peach',
             'Watermelon','Popcorn','Birthday cake','Cookie','Ice cream','Hot beverage'],
 'd3barang': ['Camera','Camera with flash','Headphone','Telephone receiver','Glasses','Sunglasses','Shopping cart','Shopping bags','Handbag','Backpack',
              'Ring','Lipstick','Nail polish','Womans hat','Top hat','Billed cap','Musical note','Musical notes','Videocassette','Clapper board',
              'Artist palette','Pencil','Paperclip','Pushpin','Rocket'],
}

def slug(n): return n.lower().replace(' ', '_').replace('-', '_')

def main():
    if OUT.exists() and OUT.stat().st_size > 10000:
        print('stiker3d.js sudah terisi, dilewati'); return
    with tempfile.TemporaryDirectory() as tmp:
        git = lambda *a: subprocess.run(['git', *a], cwd=tmp, check=True)
        subprocess.run(['git','clone','--depth','1','--filter=blob:none','--no-checkout','--quiet',REPO,tmp], check=True)
        names = [n for v in SET.values() for n in v]
        git('sparse-checkout','set','--cone', *['assets/%s/3D' % n for n in names])
        git('checkout','--quiet')
        data, miss = {}, []
        for cat, items in SET.items():
            for n in items:
                png = sorted(pathlib.Path(tmp, 'assets', n, '3D').glob('*.png'))
                if not png: miss.append(n); continue
                data[slug(n)] = [cat, 'data:image/png;base64,' + base64.b64encode(png[0].read_bytes()).decode()]
    if miss: print('Tidak ditemukan:', ', '.join(miss))
    if len(data) < 60:
        sys.exit('Stiker 3D yang terambil cuma %d. Cek koneksi atau struktur repo.' % len(data))
    OUT.write_text('window.SNAPIN_3D=' + json.dumps(data, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('Stiker 3D: %d buah, %.1f MB' % (len(data), OUT.stat().st_size / 1e6))

main()
