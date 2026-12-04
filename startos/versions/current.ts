import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2026.11.16.1:4',
  releaseNotes: {
    en_US:
      'Shelfarr can now use StartOS shared volumes. Give Shelfarr access to a volume in StartOS and it is mounted at /mnt/volumes/<volume name>; with read/write access, Media Storage can put the audiobook, ebook and comic folders there, and a qBittorrent that downloads to a shared volume Shelfarr also has access to can be imported from. Renaming a volume updates recorded library paths, but Reference imports still use their original download paths. Requires StartOS 0.4.3 or later.',
    es_ES:
      'Shelfarr ahora puede usar volúmenes compartidos de StartOS. Da a Shelfarr acceso a un volumen en StartOS y se monta en /mnt/volumes/<nombre del volumen>; con acceso de lectura y escritura, Almacenamiento multimedia puede colocar allí las carpetas de audiolibros, libros electrónicos y cómics, y se puede importar desde un qBittorrent que descarga en un volumen compartido al que Shelfarr también tiene acceso. Renombrar un volumen actualiza las rutas de la biblioteca, pero las importaciones por referencia siguen usando sus rutas de descarga originales. Requiere StartOS 0.4.3 o posterior.',
    de_DE:
      'Shelfarr kann jetzt geteilte StartOS-Volumes nutzen. Shelfarr in StartOS Zugriff auf ein Volume geben, dann wird es unter /mnt/volumes/<Volume-Name> eingehängt; mit Lese-/Schreibzugriff kann Medienspeicher die Hörbuch-, E-Book- und Comicordner dort ablegen, und aus einem qBittorrent, das auf ein geteiltes Volume herunterlädt, auf das Shelfarr ebenfalls Zugriff hat, kann importiert werden. Das Umbenennen eines Volumes aktualisiert gespeicherte Bibliothekspfade, aber Referenzimporte verwenden weiterhin ihre ursprünglichen Download-Pfade. Erfordert StartOS 0.4.3 oder neuer.',
    pl_PL:
      'Shelfarr może teraz korzystać z woluminów współdzielonych StartOS. Przyznaj Shelfarr dostęp do woluminu w StartOS, a zostanie zamontowany w /mnt/volumes/<nazwa woluminu>; przy dostępie do odczytu i zapisu Magazyn multimediów może umieścić tam foldery audiobooków, ebooków i komiksów, a import jest możliwy z qBittorrent pobierającego na wolumin współdzielony, do którego Shelfarr również ma dostęp. Zmiana nazwy woluminu aktualizuje zapisane ścieżki biblioteki, ale importy przez odwołanie nadal używają pierwotnych ścieżek pobierania. Wymaga StartOS 0.4.3 lub nowszego.',
    fr_FR:
      'Shelfarr peut désormais utiliser les volumes partagés StartOS. Donnez à Shelfarr l’accès à un volume dans StartOS et il est monté dans /mnt/volumes/<nom du volume> ; avec un accès en lecture/écriture, Stockage multimédia peut y placer les dossiers de livres audio, d’ebooks et de bandes dessinées, et l’import est possible depuis un qBittorrent qui télécharge sur un volume partagé auquel Shelfarr a aussi accès. Renommer un volume met à jour les chemins enregistrés de la bibliothèque, mais les imports par référence conservent leurs chemins de téléchargement d’origine. Nécessite StartOS 0.4.3 ou ultérieur.',
  },
  migrations: { up: async () => {}, down: IMPOSSIBLE },
})
