import random
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


QUESTIONS = [
    {
        "id": 1,
        "question": "Which keyword is used to define a function in Python?",
        "options": {"A": "func", "B": "def", "C": "function", "D": "make"},
        "answer": "B",
    },
    {
        "id": 2,
        "question": "Which of these is a Python list?",
        "options": {"A": "[1, 2, 3]", "B": "(1, 2, 3)", "C": "{1, 2, 3}", "D": "<1, 2, 3>"},
        "answer": "A",
    },
    {
        "id": 3,
        "question": "What is the result of 3 + 2 in Python?",
        "options": {"A": "32", "B": "6", "C": "5", "D": "Error"},
        "answer": "C",
    },
    {
        "id": 4,
        "question": "Which built-in function displays text on the screen?",
        "options": {"A": "show()", "B": "write()", "C": "display()", "D": "print()"},
        "answer": "D",
    },
    {
        "id": 5,
        "question": "Which file extension is commonly used for Python files?",
        "options": {"A": ".pt", "B": ".python", "C": ".py", "D": ".pyt"},
        "answer": "C",
    },
]


class Question(BaseModel):
    id: int
    question: str
    options: dict[str, str]


class AnswerSubmission(BaseModel):
    question_id: int
    answer: str = Field(min_length=1, max_length=10)


class AnswerResult(BaseModel):
    question_id: int
    answer: str
    is_correct: bool
    correct_answer: str
    correct_option: str


app = FastAPI(title="Python Quiz Chatbot API", version="1.0.0")
app.mount(
    "/frontend",
    StaticFiles(directory=Path(__file__).parent / "frontend", html=True),
    name="frontend",
)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/questions", response_model=list[Question])
def list_questions():
    return QUESTIONS


@app.get("/api/questions/random", response_model=Question)
def get_random_question():
    return random.choice(QUESTIONS)


@app.get("/api/questions/{question_id}", response_model=Question)
def get_question(question_id: int):
    question = next((item for item in QUESTIONS if item["id"] == question_id), None)
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found")
    return question


@app.post("/api/answers", response_model=AnswerResult)
def check_answer(submission: AnswerSubmission):
    question = next(
        (item for item in QUESTIONS if item["id"] == submission.question_id), None
    )
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found")

    answer = submission.answer.strip().upper()
    if answer not in question["options"]:
        raise HTTPException(
            status_code=422,
            detail="Answer must be one of the listed choices: A, B, C, or D",
        )

    correct_answer = question["answer"]
    return {
        "question_id": question["id"],
        "answer": answer,
        "is_correct": answer == correct_answer,
        "correct_answer": correct_answer,
        "correct_option": question["options"][correct_answer],
    }


def run_chatbot():
    print("Welcome to the Python quiz chatbot!")
    print("Answer with A, B, C, or D. Type Q at any time to quit.\n")

    while True:
        question = random.choice(QUESTIONS)
        print(question["question"])
        for letter, option in question["options"].items():
            print(f"  {letter}. {option}")

        while True:
            try:
                response = input("Your answer (A-D, or Q to quit): ").strip().upper()
            except EOFError:
                print("\nThanks for chatting. Goodbye!")
                return

            if response == "Q":
                print("Thanks for chatting. Goodbye!")
                return
            if response not in question["options"]:
                print("Please choose one of the listed answers: A, B, C, or D.")
                continue

            if response == question["answer"]:
                print("Correct!\n")
            else:
                correct_answer = question["answer"]
                print(
                    f"Not quite. The correct answer is {correct_answer}. "
                    f"{question['options'][correct_answer]}\n"
                )
            break


if __name__ == "__main__":
    run_chatbot()