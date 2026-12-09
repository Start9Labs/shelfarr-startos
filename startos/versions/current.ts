import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2026.11.16.1:4',
  releaseNotes: {
    en_US:
      'Shelfarr can now use StartOS shared volumes. With read/write access, Media Storage can put the audiobook, ebook and comic folders beneath /mnt/volumes/<volume name>. Shelfarr can import from qBittorrent or NZBGet when it has access to their download volume. Renaming a volume updates recorded library paths, but Reference imports still use their original download paths. Requires StartOS 0.4.3 or later.',
    es_ES:
      'Shelfarr ahora puede usar volúmenes compartidos de StartOS. Con acceso de lectura y escritura, Almacenamiento multimedia puede colocar las carpetas de audiolibros, libros electrónicos y cómics en /mnt/volumes/<nombre del volumen>. Shelfarr puede importar desde qBittorrent o NZBGet si tiene acceso a su volumen de descargas. Renombrar un volumen actualiza las rutas de la biblioteca, pero las importaciones por referencia siguen usando sus rutas de descarga originales. Requiere StartOS 0.4.3 o posterior.',
    de_DE:
      'Shelfarr kann jetzt geteilte StartOS-Volumes nutzen. Mit Lese-/Schreibzugriff kann Medienspeicher die Hörbuch-, E-Book- und Comicordner unter /mnt/volumes/<Volume-Name> ablegen. Shelfarr kann aus qBittorrent oder NZBGet importieren, wenn es Zugriff auf deren Download-Volume hat. Das Umbenennen eines Volumes aktualisiert gespeicherte Bibliothekspfade, aber Referenzimporte verwenden weiterhin ihre ursprünglichen Download-Pfade. Erfordert StartOS 0.4.3 oder neuer.',
    pl_PL:
      'Shelfarr może teraz korzystać z woluminów współdzielonych StartOS. Przy dostępie do odczytu i zapisu Magazyn multimediów może umieścić foldery audiobooków, ebooków i komiksów w /mnt/volumes/<nazwa woluminu>. Shelfarr może importować z qBittorrent lub NZBGet, jeśli ma dostęp do ich woluminu pobierania. Zmiana nazwy woluminu aktualizuje ścieżki biblioteki, ale importy przez odwołanie nadal używają pierwotnych ścieżek pobierania. Wymaga StartOS 0.4.3 lub nowszego.',
    fr_FR:
      'Shelfarr peut désormais utiliser les volumes partagés StartOS. Avec un accès en lecture et en écriture, Stockage multimédia peut placer les dossiers de livres audio, d’ebooks et de bandes dessinées dans /mnt/volumes/<nom du volume>. Shelfarr peut importer depuis qBittorrent ou NZBGet s’il a accès à leur volume de téléchargement. Renommer un volume met à jour les chemins de la bibliothèque, mais les imports par référence conservent leurs chemins de téléchargement d’origine. Nécessite StartOS 0.4.3 ou ultérieur.',
  },
  migrations: { up: async () => {}, down: IMPOSSIBLE },
})
