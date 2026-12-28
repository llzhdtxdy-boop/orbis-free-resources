The connector is built and smoke-tested by the media workflow before its catalog entry is published. License checks are performed per item; see ../../media-connectors/README.md for the allowlist.

Current verification: Orbis SDK smoke test passes all four stages (manifest, search, detail/chapters, resolve). The smoke run skips downloading the full movie; device playback remains a separate final check.
Final catalog rebuild requested after the book connector job completed; keep the book, video, and music indexes separate.
