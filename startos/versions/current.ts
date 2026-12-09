import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2026.12.7.1:0',
  releaseNotes: {
    en_US: `Shelfarr can now use StartOS shared volumes. With read/write access, Media Storage can put the audiobook, ebook and comic folders beneath /mnt/volumes/<volume name>. Shelfarr can import from qBittorrent or NZBGet when it has access to their download volume. Renaming a volume updates recorded library paths, but Reference imports still use their original download paths. Requires StartOS 0.4.3 or later.

Updated Shelfarr to 2026.12.07.1.

- New: FB2 ebooks are accepted
- Fix: torrents containing only archives fail with a clear message, and automatic selection tries the next release
- Fix: duplicate checks recognize books already acquired
- Fix: searches for non-Latin titles and short titles return relevant results
- Fix: Z-Library search keeps working after login and falls back when a mirror is blocked
- Fix: health checks and Audiobookshelf library sync follow their configured intervals

[Full release notes](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
    es_ES: `Shelfarr ahora puede usar volúmenes compartidos de StartOS. Con acceso de lectura y escritura, Almacenamiento multimedia puede colocar las carpetas de audiolibros, libros electrónicos y cómics en /mnt/volumes/<nombre del volumen>. Shelfarr puede importar desde qBittorrent o NZBGet si tiene acceso a su volumen de descargas. Renombrar un volumen actualiza las rutas de la biblioteca, pero las importaciones por referencia siguen usando sus rutas de descarga originales. Requiere StartOS 0.4.3 o posterior.

Shelfarr actualizado a 2026.12.07.1.

- Nuevo: se aceptan libros electrónicos FB2
- Corrección: los torrents que solo contienen archivos comprimidos fallan con un mensaje claro y la selección automática prueba la siguiente versión
- Corrección: la detección de duplicados reconoce los libros ya adquiridos
- Corrección: las búsquedas de títulos no latinos y títulos cortos devuelven resultados relevantes
- Corrección: la búsqueda en Z-Library sigue funcionando tras iniciar sesión y recurre a otro espejo si uno está bloqueado
- Corrección: las comprobaciones de estado y la sincronización de bibliotecas de Audiobookshelf respetan sus intervalos configurados

[Notas completas](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
    de_DE: `Shelfarr kann jetzt geteilte StartOS-Volumes nutzen. Mit Lese-/Schreibzugriff kann Medienspeicher die Hörbuch-, E-Book- und Comicordner unter /mnt/volumes/<Volume-Name> ablegen. Shelfarr kann aus qBittorrent oder NZBGet importieren, wenn es Zugriff auf deren Download-Volume hat. Das Umbenennen eines Volumes aktualisiert gespeicherte Bibliothekspfade, aber Referenzimporte verwenden weiterhin ihre ursprünglichen Download-Pfade. Erfordert StartOS 0.4.3 oder neuer.

Shelfarr auf 2026.12.07.1 aktualisiert.

- Neu: FB2-E-Books werden akzeptiert
- Behoben: Torrents, die nur Archive enthalten, schlagen mit einer klaren Meldung fehl, und die automatische Auswahl versucht das nächste Release
- Behoben: Duplikatprüfungen erkennen bereits erworbene Bücher
- Behoben: Suchen nach nicht-lateinischen und kurzen Titeln liefern passende Ergebnisse
- Behoben: Die Z-Library-Suche funktioniert nach der Anmeldung weiter und weicht bei einem blockierten Mirror aus
- Behoben: Statusprüfungen und die Audiobookshelf-Bibliothekssynchronisierung folgen ihren eingestellten Intervallen

[Vollständige Versionshinweise](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
    pl_PL: `Shelfarr może teraz korzystać z woluminów współdzielonych StartOS. Przy dostępie do odczytu i zapisu Magazyn multimediów może umieścić foldery audiobooków, ebooków i komiksów w /mnt/volumes/<nazwa woluminu>. Shelfarr może importować z qBittorrent lub NZBGet, jeśli ma dostęp do ich woluminu pobierania. Zmiana nazwy woluminu aktualizuje ścieżki biblioteki, ale importy przez odwołanie nadal używają pierwotnych ścieżek pobierania. Wymaga StartOS 0.4.3 lub nowszego.

Zaktualizowano Shelfarr do 2026.12.07.1.

- Nowość: akceptowane są ebooki FB2
- Poprawka: torrenty zawierające wyłącznie archiwa kończą się czytelnym komunikatem, a automatyczny wybór próbuje kolejnego wydania
- Poprawka: sprawdzanie duplikatów rozpoznaje już pozyskane książki
- Poprawka: wyszukiwanie tytułów niełacińskich i krótkich tytułów zwraca trafne wyniki
- Poprawka: wyszukiwanie w Z-Library działa po zalogowaniu i przełącza się na inny serwer lustrzany, gdy jeden jest zablokowany
- Poprawka: kontrole stanu i synchronizacja bibliotek Audiobookshelf działają według ustawionych interwałów

[Pełne informacje o wydaniu](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
    fr_FR: `Shelfarr peut désormais utiliser les volumes partagés StartOS. Avec un accès en lecture et en écriture, Stockage multimédia peut placer les dossiers de livres audio, d’ebooks et de bandes dessinées dans /mnt/volumes/<nom du volume>. Shelfarr peut importer depuis qBittorrent ou NZBGet s’il a accès à leur volume de téléchargement. Renommer un volume met à jour les chemins de la bibliothèque, mais les imports par référence conservent leurs chemins de téléchargement d’origine. Nécessite StartOS 0.4.3 ou ultérieur.

Shelfarr mis à jour vers 2026.12.07.1.

- Nouveau : les ebooks FB2 sont acceptés
- Correction : les torrents ne contenant que des archives échouent avec un message clair, et la sélection automatique essaie la version suivante
- Correction : la détection des doublons reconnaît les livres déjà acquis
- Correction : les recherches de titres non latins et de titres courts renvoient des résultats pertinents
- Correction : la recherche Z-Library continue de fonctionner après connexion et bascule si un miroir est bloqué
- Correction : les contrôles de santé et la synchronisation des bibliothèques Audiobookshelf suivent leurs intervalles configurés

[Notes de version complètes](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
