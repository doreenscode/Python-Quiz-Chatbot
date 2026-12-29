import unittest

from fastapi.testclient import TestClient

from main import app


class QuizApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_check(self):
        response = self.client.get("/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_list_questions_does_not_expose_answers(self):
        response = self.client.get("/api/questions")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 5)
        self.assertEqual(set(response.json()[0]), {"id", "question", "options"})

    def test_get_random_question(self):
        response = self.client.get("/api/questions/random")

        self.assertEqual(response.status_code, 200)
        self.assertIn(response.json()["id"], range(1, 6))

    def test_get_question_and_unknown_question(self):
        response = self.client.get("/api/questions/1")
        missing_response = self.client.get("/api/questions/99")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["id"], 1)
        self.assertEqual(missing_response.status_code, 404)

    def test_check_correct_answer_case_insensitively(self):
        response = self.client.post(
            "/api/answers", json={"question_id": 1, "answer": " b "}
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["is_correct"])
        self.assertEqual(response.json()["answer"], "B")
        self.assertEqual(response.json()["correct_option"], "def")

    def test_check_incorrect_answer(self):
        response = self.client.post(
            "/api/answers", json={"question_id": 1, "answer": "A"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["is_correct"])
        self.assertEqual(response.json()["correct_answer"], "B")

    def test_reject_invalid_answer_and_unknown_question(self):
        invalid_answer = self.client.post(
            "/api/answers", json={"question_id": 1, "answer": "Q"}
        )
        unknown_question = self.client.post(
            "/api/answers", json={"question_id": 99, "answer": "A"}
        )

        self.assertEqual(invalid_answer.status_code, 422)
        self.assertEqual(unknown_question.status_code, 404)


if __name__ == "__main__":
    unittest.main()