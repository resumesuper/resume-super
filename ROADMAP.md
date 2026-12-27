# ResumeSuper roadmap

The goal is for someone to finish a first application, keep the original and confidently tailor the next one. A save failure, privacy issue, blocked keyboard action or incorrect export takes priority over new features.

## First standalone release

- **Protect existing work.** Exercise migration, conflicting edits, interrupted saves and editable backups. Check that a restored application opens as an independent copy.
- **Verify the files people send.** Keep the PDF and print checks across 103 layouts on A4 and US Letter. Test both PDF styles, formatted links, long names and hidden images. Check Word reflow and browser print when fonts lack a character.
- **Make installation repeatable.** Test the source archive, prebuilt static files and Docker service without credentials. Keep the optional AI pilot separate.
- **Prepare for reports.** Confirm that contributors can reproduce issues with fictional documents and report security problems privately.

See [release checks](docs/RELEASE.md), [current results](docs/product/DELIVERY.md) and [known limitations](docs/product/DELIVERY.md#remaining-checks).

## Next priorities

| Question | How to investigate |
| --- | --- |
| Can a first-time writer finish without help? | Observe the [three application tasks](docs/product/VALIDATION.md#moderated-sessions) and record where people need help. |
| Can someone edit and save comfortably on a phone? | Check selection, keyboard overlap, rotation, cancellation and sharing a PDF on physical iPhones and Android devices. |
| Can a screen reader user complete the same work? | Check section navigation, focus return, save announcements and recovery with VoiceOver and a Windows screen reader. |
| Can contributors improve a layout or translation safely? | Use [one template](ASSETS.md#regenerate-previews) to check the instructions, both languages, exports and compatibility with a saved draft. |

## Longer-term possibilities

Explore offline installation, broader script support and additional translations as needs emerge. Keep the editor usable without a network service for document storage or PDF generation. Review the [hosted AI setup](docs/LAUNCH.md) for privacy, reliability and operating costs before launch. Account sync would need a separate review.

[Suggest a change](CONTRIBUTING.md) · [Read the changelog](CHANGELOG.md)
