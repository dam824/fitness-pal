"""Paquets V4.2 livrés sans secrets, bases locales ou dépendances de développement."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

common = ['compose.yaml', 'gateway.conf', 'Dockerfile.frontend', '.dockerignore',
          'init.sh', '.env.example', 'docs', 'README.md', 'LICENCES.md', 'scripts/backup.sh',
          'scripts/restore.sh', 'backend', 'src', 'public', 'scripts/offline.js',
          'scripts/worker.js', 'index.html', 'package.json', 'package-lock.json',
          'tsconfig.json', 'vite.config.ts']
sources = ['art', 'tests', 'qa', 'scripts/archives.py', '.prettierrc', '.gitignore']

def allowed(path):
    if path.name == 'premier-compte.png' or not path.is_file() or path.is_symlink() or path.name in {'.DS_Store','.phpunit.result.cache','auth.json'}:
        return False
    if path.name.startswith('.env') and path != Path('.env.example'):
        return False
    if set(path.parts) & {'node_modules','vendor','.git','__pycache__','sauvegardes'}:
        return False
    if path.suffix in {'.sqlite','.db','.dump','.log','.key','.pem','.pyc'}:
        return False
    if str(path).startswith(('backend/bootstrap/cache/', 'backend/storage/')):
        return path.name == '.gitignore'
    return True

def bundle(name, entries):
    with ZipFile(name + '.zip', 'w', compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for entry in entries:
            root = Path(entry)
            assert root.exists(), root
            for path in sorted(root.rglob('*')) if root.is_dir() else [root]:
                if allowed(path):
                    archive.write(path, name+'/'+str(path))
    with ZipFile(name + '.zip') as archive:
        assert archive.testzip() is None
        files = [p.split('/',1)[1] for p in archive.namelist()]
        assert len(set(files))==len(files)
        for f in ['Dockerfile.frontend','.dockerignore','index.html','scripts/worker.js','public/anatomy/atlas.bin','package-lock.json','src/main.ts','backend/artisan','backend/composer.lock','gateway.conf','init.sh']:
            assert f in files
        assert not any('/.env' in '/'+f and f!='.env.example' for f in files)
        print(name, len(files), 'fichiers contrôlés')

bundle('Elan-V4.2-NAS', common)
bundle('Elan-V4.2-Sources', common+sources)
