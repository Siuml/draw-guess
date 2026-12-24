import test from "node:test";
import assert from "node:assert/strict";
import {
  drawUniqueNumbers,
  validateClueText,
  evaluateCoopOrder,
  evaluatePairs,
  sanitizeCardsForViewer,
  pickRandomTheme
} from "../src/lib/ito-rules.js";

test("drawUniqueNumbers returns unique numbers in 1..100", () => {
  const nums = drawUniqueNumbers(25);
  assert.equal(nums.length, 25);
  assert.equal(new Set(nums).size, 25);
  for (const n of nums) {
    assert.ok(n >= 1 && n <= 100);
  }
});

test("validateClueText blocks direct number spoilers and allows ACG clues", () => {
  assert.ok(validateClueText(""));
  assert.equal(validateClueText("", true), null);
  assert.ok(validateClueText("85"));
  assert.ok(validateClueText("大概70"));
  assert.ok(validateClueText("50左右"));
  assert.equal(validateClueText("开局就领便当的路人"), null);
  assert.equal(validateClueText("五条悟的无量空处"), null);
});

test("evaluateCoopOrder handles perfect and mistaken orders", () => {
  const perfect = evaluateCoopOrder([
    { id: 1, player_name: "A", card_number: 12, clue_text: "低" },
    { id: 2, player_name: "B", card_number: 48, clue_text: "中" },
    { id: 3, player_name: "C", card_number: 91, clue_text: "高", anime_char_name: "五条悟" }
  ], "classic", 2);
  assert.equal(perfect.is_perfect, true);
  assert.equal(perfect.mistakes, 0);
  assert.equal(perfect.correct_steps, 2);
  assert.equal(perfect.score_delta, 5); // 2 + 3 bonus
  assert.equal(perfect.new_lives, 3); // healed 1 up to max 3
  assert.equal(perfect.awards.biggest_outlier, null);
  assert.equal(perfect.awards.best_anime_user.player_name, "C");

  const imperfect = evaluateCoopOrder([
    { id: 1, player_name: "A", card_number: 80, clue_text: "错位" },
    { id: 2, player_name: "B", card_number: 25, clue_text: "偏低" },
    { id: 3, player_name: "C", card_number: 95, clue_text: "很高" }
  ], "classic", 3);
  assert.equal(imperfect.is_perfect, false);
  assert.equal(imperfect.mistakes, 1);
  assert.equal(imperfect.new_lives, 2);
  assert.ok(imperfect.awards.biggest_outlier);
});

test("evaluatePairs scores exact 100, closest <=100, and bust >100", () => {
  const cards = [
    { player_name: "A", card_number: 40, clue_text: "a" },
    { player_name: "B", card_number: 60, clue_text: "b" },
    { player_name: "C", card_number: 70, clue_text: "c" },
    { player_name: "D", card_number: 50, clue_text: "d" },
    { player_name: "E", card_number: 15, clue_text: "e" }
  ];
  const pairs = [
    { id: 1, from_player: "A", to_player: "B" }, // 100 exact -> +5 each
    { id: 2, from_player: "C", to_player: "D" }  // 120 bust -> 0
  ];
  const res = evaluatePairs(cards, pairs);
  assert.equal(res.perfect_pairs.length, 1);
  assert.equal(res.score_by_player.A, 5);
  assert.equal(res.score_by_player.B, 5);
  assert.equal(res.score_by_player.C, undefined);
  assert.equal(res.unpaired.length, 1);
  assert.equal(res.unpaired[0].player_name, "E");
});

test("sanitizeCardsForViewer hides others secret numbers before reveal", () => {
  const cards = [
    { id: 1, player_name: "A", card_number: 17, clue_text: "x", submitted_at: "2026-01-01" },
    { id: 2, player_name: "B", card_number: 88, clue_text: "y", submitted_at: "2026-01-01" }
  ];
  const hidden = sanitizeCardsForViewer(cards, "ordering", "A");
  assert.equal(hidden[0].card_number, 17);
  assert.equal(hidden[1].card_number, null);

  const shown = sanitizeCardsForViewer(cards, "reveal", "A");
  assert.equal(shown[0].card_number, 17);
  assert.equal(shown[1].card_number, 88);
});

test("pickRandomTheme respects exclusions and theme packs", () => {
  const first = pickRandomTheme([]);
  const second = pickRandomTheme([first.id]);
  assert.notEqual(second.id, first.id);

  for (const pack of ["anime", "game", "party", "campus", "literature"]) {
    const picked = pickRandomTheme([], pack);
    assert.equal(picked.pack, pack);
  }
  const fallback = pickRandomTheme([], "all");
  assert.equal(fallback.pack, "anime");
});

test("evaluateCoopOrder computes deviation map and guess bonus scoring", () => {
  const res = evaluateCoopOrder([
    { id: 1, player_name: "A", card_number: 10, clue_text: "low", guess_target: "2" },       // pos 2 is 80 (OK) -> miss
    { id: 2, player_name: "B", card_number: 80, clue_text: "high", guess_target: "3" },      // pos 3 is 35 (BAD) -> hit +2
    { id: 3, player_name: "C", card_number: 35, clue_text: "mid", guess_target: "perfect" }  // not perfect -> miss
  ], "party", 3, { useDeviationRank: true, useGuessBonus: true });

  assert.equal(res.deviation_by_player.A, 0);
  assert.equal(res.deviation_by_player.B, 1); // placed 2, true 3
  assert.equal(res.deviation_by_player.C, 1); // placed 3, true 2
  assert.equal(res.guess_bonus_by_player.A, 0);
  assert.equal(res.guess_bonus_by_player.B, 2);
  assert.equal(res.guess_bonus_by_player.C, 0);

  const perfectRes = evaluateCoopOrder([
    { id: 1, player_name: "A", card_number: 10, clue_text: "low", guess_target: "perfect" },
    { id: 2, player_name: "B", card_number: 60, clue_text: "high", guess_target: "2" }
  ], "party", 3, { useGuessBonus: true });
  assert.equal(perfectRes.guess_bonus_by_player.A, 2);
  assert.equal(perfectRes.guess_bonus_by_player.B, 0);
});

test("sanitizeCardsForViewer hides others guess_target before reveal", () => {
  const cards = [
    { id: 1, player_name: "A", card_number: 17, clue_text: "x", guess_target: "2", submitted_at: "2026-01-01" },
    { id: 2, player_name: "B", card_number: 88, clue_text: "y", guess_target: "perfect", submitted_at: "2026-01-01" }
  ];
  const hidden = sanitizeCardsForViewer(cards, "ordering", "A");
  assert.equal(hidden[0].guess_target, "2");
  assert.equal(hidden[1].has_guessed, true);
  assert.equal(hidden[1].guess_target, "");

  const shown = sanitizeCardsForViewer(cards, "reveal", "A");
  assert.equal(shown[1].guess_target, "perfect");
});
