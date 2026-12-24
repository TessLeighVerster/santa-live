PROJECT: SANTA, LIVE (working title)
Build a real-time 3D Santa tracker for the web. Santa's position comes from the actual time. He flies past world landmarks, and each stop shows that place's light, music and Christmas traditions. It must be far more beautiful than noradsanta.org/map, which shows a daylight satellite map covered in road labels.

HOW TO WORK
Today is 24 December 2026 and Santa is already flying. Work through the milestones in order. After each one, run its check, take screenshots at 390x844 and 1440x900, fix what looks weak, commit and continue. Use UK spelling.
If time runs short, cut in this order: hidden delights, snowballs, Oaxaca scene, Lagos scene, clouds.
Never cut: live clock, globe, landmarks, share card, mobile check.

1. SANTA'S CLOCK
- Position is a pure function of the current UTC time and the ROUTE below. Everyone sees him in the same place at the same moment. No backend.
- STOP = he stays 5 minutes. VIA = a landmark he slows down over without stopping.
- Between points, follow the great circle (slerp) with smoothstep easing. Altitude rises and falls as sin(pi * progress).
- Recalculate from the clock every frame. Never accumulate time.
- Correct wrong device clocks: send a HEAD request to our own origin with no-store, read the Date header and keep the offset. Fall back to the device clock.
- Show local times with Intl.DateTimeFormat and the stop's time zone.
- "Next stop" and its countdown skip VIA points. Show those as "Passing the Taj Mahal".
- For testing, ?t=2026-12-24T22:00:00Z sets the start time and &speed=60 speeds it up. Show a "preview" tag when used.
- Before departure: countdown. After return: "Santa is home", plus a clearly labelled replay.
- The gift counter also comes from the time, labelled "elf estimate".

ROUTE (type | name | lat | lon | UTC arrival, day-hour:minute, December 2026 | time zone | landmark to circle)
START | North Pole | 90 | 0 | 24-09:00
STOP | Kiritimati, Kiribati | 1.87 | -157.43 | 24-10:00 | Pacific/Kiritimati | coral atoll
STOP | Auckland, New Zealand | -36.85 | 174.76 | 24-10:50 | Pacific/Auckland | Sky Tower
STOP | Suva, Fiji | -18.14 | 178.44 | 24-11:45 | Pacific/Fiji | reef and harbour
STOP | Sydney, Australia | -33.87 | 151.21 | 24-12:55 | Australia/Sydney | Opera House
STOP | Port Moresby, Papua New Guinea | -9.44 | 147.18 | 24-13:45 | Pacific/Port_Moresby | harbour
STOP | Tokyo, Japan | 35.68 | 139.69 | 24-14:40 | Asia/Tokyo | Tokyo Tower, then Mount Fuji on departure
STOP | Seoul, South Korea | 37.57 | 126.98 | 24-15:10 | Asia/Seoul | N Seoul Tower
STOP | San Fernando, Philippines | 15.03 | 120.69 | 24-15:55 | Asia/Manila | Mount Arayat
STOP | Ho Chi Minh City, Vietnam | 10.78 | 106.70 | 24-16:50 | Asia/Ho_Chi_Minh | Notre-Dame Cathedral
VIA | Angkor Wat, Cambodia | 13.412 | 103.867 | 24-17:01
VIA | Taj Mahal, India | 27.175 | 78.042 | 24-17:40
STOP | Kochi, India | 9.97 | 76.24 | 24-18:20 | Asia/Kolkata | Fort Kochi fishing nets
VIA | Burj Khalifa, UAE | 25.197 | 55.274 | 24-19:05
STOP | Tbilisi, Georgia | 41.72 | 44.79 | 24-19:50 | Asia/Tbilisi | Narikala Fortress
STOP | Lalibela, Ethiopia | 12.03 | 39.04 | 24-20:40 | Africa/Addis_Ababa | rock-hewn churches, from a respectful distance
STOP | Nairobi, Kenya | -1.29 | 36.82 | 24-20:58 | Africa/Nairobi | skyline
VIA | Kilimanjaro, Tanzania | -3.067 | 37.355 | 24-21:05
VIA | Great Pyramid of Giza, Egypt | 29.979 | 31.134 | 24-21:15
STOP | Kyiv, Ukraine | 50.45 | 30.52 | 24-21:25 | Europe/Kyiv | Saint Sophia Cathedral
VIA | Victoria Falls, Zambia and Zimbabwe | -17.924 | 25.857 | 24-21:47
STOP | Cape Town, South Africa | -33.92 | 18.42 | 24-22:00 | Africa/Johannesburg | Table Mountain
STOP | Lagos, Nigeria | 6.45 | 3.39 | 24-22:25 | Africa/Lagos | Third Mainland Bridge
VIA | Colosseum, Italy | 41.890 | 12.492 | 24-22:42
STOP | Naples, Italy | 40.85 | 14.27 | 24-22:45 | Europe/Rome | Vesuvius
STOP | Kraków, Poland | 50.06 | 19.94 | 24-22:57 | Europe/Warsaw | Wawel Castle
STOP | Nuremberg, Germany | 49.45 | 11.08 | 24-23:08 | Europe/Berlin | Nuremberg Castle
STOP | Barcelona, Spain | 41.39 | 2.17 | 24-23:20 | Europe/Madrid | Sagrada Família
VIA | Eiffel Tower, France | 48.858 | 2.294 | 24-23:36
STOP | London, UK | 51.51 | -0.13 | 24-23:45 | Europe/London | Tower Bridge
STOP | Accra, Ghana | 5.60 | -0.19 | 25-00:05 | Africa/Accra | Black Star Gate
STOP | Reykjavík, Iceland | 64.15 | -21.94 | 25-00:25 | Atlantic/Reykjavik | Hallgrímskirkja
STOP | Praia, Cabo Verde | 14.93 | -23.51 | 25-00:55 | Atlantic/Cape_Verde | Pico do Fogo on the horizon
STOP | Nuuk, Greenland | 64.18 | -51.72 | 25-01:50 | America/Nuuk | fjord and icebergs
STOP | Salvador, Brazil | -12.97 | -38.50 | 25-02:35 | America/Bahia | Lacerda Elevator
VIA | Christ the Redeemer, Brazil | -22.952 | -43.210 | 25-02:47
VIA | Iguazu Falls, Argentina and Brazil | -25.695 | -54.437 | 25-02:52
STOP | Buenos Aires, Argentina | -34.60 | -58.38 | 25-02:58 | America/Argentina/Buenos_Aires | Obelisco
VIA | Machu Picchu, Peru | -13.163 | -72.545 | 25-03:15
VIA | Angel Falls, Venezuela | 5.970 | -62.536 | 25-03:29
STOP | Caracas, Venezuela | 10.48 | -66.90 | 25-03:35 | America/Caracas | El Ávila mountain
STOP | San Juan, Puerto Rico | 18.47 | -66.11 | 25-03:52 | America/Puerto_Rico | El Morro fortress
STOP | Bogotá, Colombia | 4.71 | -74.07 | 25-04:25 | America/Bogota | Monserrate
STOP | Kingston, Jamaica | 17.97 | -76.79 | 25-04:45 | America/Jamaica | Blue Mountains
STOP | New York, USA | 40.71 | -74.01 | 25-05:05 | America/New_York | Statue of Liberty
STOP | New Orleans, USA | 29.95 | -90.07 | 25-05:40 | America/Chicago | St. Louis Cathedral
VIA | Chichén Itzá, Mexico | 20.684 | -88.568 | 25-05:52
STOP | Oaxaca, Mexico | 17.07 | -96.73 | 25-06:00 | America/Mexico_City | Monte Albán
STOP | Santa Fe, USA | 35.69 | -105.94 | 25-06:50 | America/Denver | adobe skyline
VIA | Grand Canyon, USA | 36.107 | -112.113 | 25-07:03
STOP | Vancouver, Canada | 49.28 | -123.12 | 25-07:50 | America/Vancouver | Lions Gate Bridge
VIA | Denali, USA | 63.069 | -151.007 | 25-08:45
STOP | Anchorage, USA | 61.22 | -149.90 | 25-08:50 | America/Anchorage | Chugach Mountains
STOP | Honolulu, USA | 21.31 | -157.86 | 25-09:50 | Pacific/Honolulu | Diamond Head
STOP | Pago Pago, American Samoa | -14.28 | -170.70 | 25-10:50 | Pacific/Pago_Pago | harbour peaks
END | North Pole | 90 | 0 | 25-12:30

2. LANDMARK FLY-PASTS
- Every landmark is our own detailed miniature, standing oversized on the globe so it reads on a phone, and lit warmly from below.
- From 20 seconds before a VIA until 20 seconds after, drop the camera low beside the sleigh and sweep past with the landmark filling a third of the frame. Santa banks and golden dust lights it up. Show its name and country.
- At a STOP he circles the landmark, then lands.
- The fly-past only changes the camera and visual altitude, never his real position or timing.
- Keep a respectful distance from sacred sites. No landing on them, no jokes.
- Build first: Table Mountain, Victoria Falls, Great Pyramid, Colosseum, Eiffel Tower, Tower Bridge, Christ the Redeemer, Statue of Liberty. Then the rest in route order. Until one is built, show its name with a glowing light.

3. LOOK
- A realistic, hand-crafted miniature world at night: soft mist, moonlight, mossy stone, rich saturated colour, gentle depth of field. Original designs only; do not imitate any existing game's characters, symbols or interface.
- The sky stays dark. Colour comes from things that glow: lanterns, fireworks, markets, windows, candles, reflections on water.
- Colours: night #071226, moonlight #7FB4D6, lantern #FFB24A, berry #D6283B (sleigh only), snow #F6F1E7. Each stop adds its own three-colour palette.
- Real day and night for the current minute, city lights on the dark side only, atmosphere glow, clouds, sea glint, stars.
- Santa's sleigh in carved wood, brass and worn red paint. Reindeer gallop out of step. Rudolph's nose is a real light. Golden trail along the route.
- Cameras: follow (default); a six-second dive from orbit through cloud into a stop; free drag and pinch that returns to follow after eight idle seconds.
- At most four interface elements at once: status line, sound button, "When does he reach me?" button, interaction tray.

4. CULTURE
- Show how people there really spend this night. One specific, true detail beats five symbols. Include modern life as well as tradition.
- Every fact needs two sources, stored in the stop's JSON. If it can't be verified, show scenery only.
- Never write "everyone in...". Say when Christmas falls on another date: Ethiopian and Georgian Orthodox Christmas is 7 January.
- Leave out sacred or restricted material.
- Full scenes tonight: Cape Town (Christmas bands, Bo-Kaap-style street, summer night), Lagos (Detty December, yellow buses, balcony parties), Oaxaca (zócalo, paper cut-outs, piñata).
- Every other stop uses one beautiful shared scene driven by its JSON.
- Ideas to verify: parol lanterns in San Fernando; pōhutukawa blossom in Auckland; paper stars in Kochi; strawberry cake in Tokyo; Tió de Nadal in Barcelona; Yule Lads in Reykjavík; nativity scenes in Kraków; parrandas in San Juan; roller-skating to Mass in Caracas; levee bonfires near New Orleans; farolitos in Santa Fe.

5. MUSIC
- Use real recordings by named performers. Both the song and the recording must be cleared: public domain, CC0, CC BY or CC BY-SA, checked on the source page.
- Never use YouTube or Spotify rips, non-commercial or no-derivatives licences, or synthetic imitations of a tradition.
- If nothing is cleared, play sounds of the place (sea, crickets, bells, crowds) and our own sleigh-bell theme.
- Store performer, place, source, licence and date checked. Show credits on the stop. Fail the build if any are missing.
- Sound is off until tapped. Button text: "Hear Cape Town". Two-second crossfades.

6. CUTE INTERACTIONS
- Tap Santa: he waves and says "Ho ho ho!" On the third tap his hat falls off and a reindeer catches it.
- Drag a carrot to a reindeer. One sneezes glitter, one is picky, one steals the next carrot. Rudolph's nose lights the clouds.
- Flick a snowball. Santa throws one back and it slides down your screen.
- Light a lantern on your city, saved on your device only.
- Cape Town: tap band members to bring in each instrument. Lagos: honk a bus and the street answers. Oaxaca: swing at the piñata.
- Hidden delights: Santa nods off after 30 idle seconds and a reindeer nudges him; a penguin rides on the back of the sleigh; shaking the phone makes it snow, even on a Cape Town beach.
- Everything works with one thumb and by keyboard, and nothing can be failed.

7. BUILT TO SPREAD
- The loop: see Santa live, tap "When does he reach me?", pick a city, get a personal card, send it to the family group, they pick their own city.
- Card: "Santa is closest to Johannesburg at 23:52 tonight", over the live globe with his golden trail. Calculate the time from the route: his closest approach between 22:00 and 02:00 local time. If he stays more than 1,500 km away, show his nearest stop instead. Never invent a time.
- Export 9:16 and 1:1 images on the device. A child's first name may be added to the image only, never to a link or log.
- Pre-build pages such as /to/johannesburg for about 150 cities, each with its own title and 1200x630 preview image under 300 KB, so WhatsApp shows the city and time. Wording must stay true later: "at 23:52 on Christmas Eve", not "in 12 minutes".
- Use the phone's share sheet, with a WhatsApp button as fallback.
- "Film this" hides the interface for ten seconds and plays a landmark fly-past in 9:16.
- Count anonymously: cards opened, cards shared, visits from shared links.

8. TECHNOLOGY
- Vite, TypeScript, Three.js with WebGLRenderer, Web Audio, Vitest, Playwright. Fully static, on a CDN.
- Self-host NASA Blue Marble and Black Marble textures and credit NASA. No map API: a free quota would run out if this takes off.
- Budgets: Santa visible in under 3 seconds on 4G; first load under 2.5 MB; each scene or landmark set loaded one stop ahead; 30 fps on a mid-range Android; under 120 draw calls on mobile.
- Measure the first 60 frames and choose low, medium or high quality. With no WebGL, show a still image and the live text.

9. RULES
- Children will use it. No accounts, cookies, ads, trackers, device location or chat.
- No NORAD name, logo, models, data or design.
- Never say on the site that Santa isn't real.
- Support reduced motion, keyboard use, 4.5:1 contrast, a text description of where he is, and no flashing above three times a second.

10. MILESTONES
M0 Clock: text readout of position, last and next stop. Deploy.
   Check: all 39 stops arrive between 23:00 and 00:59 local time; ?t=2026-12-24T22:00:00Z reads "visiting Cape Town"; changing the device clock by an hour changes nothing.
M1 Globe, sleigh, trail, follow camera.
   Check: night falls where it is really night; fast on throttled 4G.
M2 Share loop: city picker, card, city pages, previews. Deploy. It can launch from here.
   Check: a link pasted into WhatsApp shows the right city, and card and map agree.
M3 Landmark fly-pasts: camera move plus the first eight landmarks.
   Check: preview each one; it is recognisable on a phone within two seconds.
M4 Cape Town from dive to departure. It sets the quality bar.
   Check: 30 fps on a real phone.
M5 Cute interactions.
   Check: touch and keyboard both work, and a minute of frantic tapping breaks nothing.
M6 Shared scenes for all other stops, plus the remaining landmarks.
   Check: step through all 39 stops and 15 VIA points and look at each.
M7 Lagos, then Oaxaca.
M8 Final check: low quality, no WebGL, reduced motion, credits, no console errors, and Santa's return home.

LATER, NOT TONIGHT
By 6-7 January: Epiphany and Orthodox Christmas edition with Lalibela, Tbilisi and Barcelona scenes, plus replay mode. December 2027: all stops as full scenes, with a reviewer from each place.
