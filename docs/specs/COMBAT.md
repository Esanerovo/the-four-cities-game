# Park melee combat

Acceptance, 2026-10-12: an optional, repeatable two-opponent sparring encounter near the east side of Quayside Park; keyboard F / phone Punch, keyboard B / phone Guard toggle; nearest unobstructed opponent targeting; bounded attack cooldowns, telegraphed enemy strikes, health and nonlethal victory/defeat recovery. Pause freezes combat and clears guard; transport disables attacks; New game resets the encounter; story NPCs and saves remain intact. Leaving the park cancels the encounter. Verify pure damage/target/timing rules, actual desktop and touch combat, pause/reset and chapter/mobile regressions.

This first slice implements melee only. Weapons, ranged combat, police, rewards and combat story missions are future work. Opponents use original code-drawn training clothes and gloves. Combat health/state are session-only. Opponent Arcade bodies use velocity and existing obstacle collisions; projected artwork follows their bodies.
