# PPL / learning integration increment 01
Approved 2026-12-13. Development only. Original full inventory and personal progress are retained in the authorized private Drive archive and isolated development spreadsheet, not published in the repository. 
- LearningCatalog: columns A:J as already defined. prerequisiteIds encoded as JSON array, catalogVersion string, enabled boolean.
- LearningProgress: columns A:I; events stable; unknown date, mastery and duration are empty cells. updatedAt is import date, not historical validation date.
- SettingsV3: curriculumManifest.<subject> JSON with status validated, version, totalWeight, chapterCount, weightedItemType. A complete manifest gates the percentage.
- Pure Core.learningSnapshot receives full header-bearing tables; validates unique catalog/event IDs, references and manifest totals; authoritative snapshot replaces learning fields only. Store.applyLearningSnapshot exposes the local persistence hook. Authentication, cloud retrieval, conflict resolution and automatic PPL writes remain unimplemented; do not claim live sync.
- Courses display two decimals; other percentages retain their old formatting.
- Synthetic regression fixtures are independent of personal histories. Actual student records must stay in the private data store. No retroactive XP.
