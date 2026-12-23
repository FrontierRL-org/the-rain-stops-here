# Four lines for the finished film

The cast has already done the work that changes the valley. Let the audience overhear four small pieces of it. Record close, speak at working volume and leave breath on either side. One quiet natural take and one slightly quicker take per line. Keep the words intact. There is no narrator.

| Film time | Role | Line | Direction |
|---|---|---|---|
| 00:40–00:42 | Ilex | “One end, please.” | The pipe is slipping. Ask before looking up. |
| 00:55–00:57.5 | Ilex | “Well. Here today.” | Listen through the pause. Put a little warmth on “here” and get back to work. |
| 01:32–01:39.5 | Rill | “See how high the shells are stained? That's where the water was when I was small.” | Point at the mark first. Let the memory surprise you. The three bodies share one voice. |
| 02:39–02:43.5 | Sedge | “I kept thinking I had another drawer.” | Count the empty drawers. Say it to the one you are closing. Leave the room quiet afterwards. |

## Recording and editorial handoff

- Prefer dry mono 48 kHz PCM WAV, 24-bit if available. No music, room effects or aggressive noise gate. Supply room tone separately. Name takes by cue ID, language and take number, such as `drawer.en.02.wav`. Keep recordings and consent records outside Git. Supply the approved public credit separately.
- [cues.json](cues.json) lists half-open 24 fps windows for the master. Each word must fit inside its window. Keep alternate takes and measured duration in the local production manifest. The checked-in file contains no recordings or clearance.
- Play a line only when its event was recorded with the named actor and the cut shows the corresponding action. Keep the first two requests independent. Preserve Sedge's eight seconds without music. Let the room sound stand when no take qualifies. Preserve captions for a witnessed line when voice playback is muted. Avoid captions implying that an absent character spoke.
- For a shared cut require documented permission for that use and the chosen credit. Replace missing, faulty or uncleared takes with the scene's silent alternative. Rebuild captions and check both channels after changing a take. No network synthesis or voice imitation.
