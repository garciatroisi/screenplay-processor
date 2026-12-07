import unittest

from measure_format import classify, learn_columns

PAGE = """\
                                                          4.
4   EXT. STREET - DAY                                       4
    Knowles stands at the edge of the track. A train
    pulls in on the opposite side. Tony watches from
    the door of his own train, frozen.
                        KNOWLES (O.S.)
                  (yelling)
              Look! I'M CLEAN NOW!
    He steps off the platform.
                        TONY
              No!
                        KNOWLES (CONT'D)
              Too late.
                                               CUT TO:
"""


class ClassifyTest(unittest.TestCase):
    def test_learns_columns_and_tags_lines_without_blank_separators(self):
        lines = PAGE.split("\n")

        columns, cue_consistency, _ = learn_columns(lines)
        kinds = [kind for _, kind in classify([lines], columns)[0] if kind != "blank"]

        self.assertEqual((columns.action, columns.cue, columns.dialogue, columns.parenthetical), (4, 24, 14, 18))
        self.assertEqual(cue_consistency, 1.0)
        self.assertEqual(
            kinds,
            ["page_number", "heading", "action", "action", "action", "cue", "parenthetical", "dialogue", "action",
             "cue", "dialogue", "cue", "dialogue", "transition"],
        )


if __name__ == "__main__":
    unittest.main()
