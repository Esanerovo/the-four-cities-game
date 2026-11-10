# Tideward transport references

Original reference board: tideward-transport.png (1536 x 1024), generated with the built-in image tool and inspected. Exact prompt: PROMPTS.md. Original generated output is retained; the selected image was copied unchanged into this project.

| Type             | Visual direction                                                                        | Playable role                       |
| ---------------- | --------------------------------------------------------------------------------------- | ----------------------------------- |
| Tideward minibus | Blue lower body/stripe, white upper body/roof, broad windows and sliding passenger door | Public loop between four stops      |
| Shared taxi      | Teal sedan, cream roof and taxi light                                                   | Public shared ride on the same loop |
| Keke             | Ochre body, green canopy, three wheels and passenger bench                              | Public neighborhood shuttle         |
| Everyday car     | Burgundy compact car                                                                    | Moving ambient traffic              |
| Delivery van     | Grey practical freight van                                                              | Moving ambient traffic              |

The board is concept art. VehicleView.ts supplies separate original editable isometric runtime models, not extracted painted sprites. Quayside, Market, Freight Yard and Post House stops are marked in the world. E or the touch Interact button boards a public vehicle only while stopped. During a ride, Interact requests/cancels the next stop; after arrival it can also get off immediately. Exit occurs at a validated clear curb. Rides are free. Cars and delivery vans are ambient traffic; player driving, fares, damage and interiors are future scope.

Transport runs on elapsed gameplay time and pauses with the game. Headlights follow the existing Nigeria night ambience; the service itself is not a real-world timetable. Original source and generated media are retained; no external game art or manufacturer branding is intentionally used.

The user selected blue and white for the minibus after the original board was created. VehicleView.ts now applies that livery in all runtime directions. The original mustard-colored concept board is retained unchanged as historical reference.
