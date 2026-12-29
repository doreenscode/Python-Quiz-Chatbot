# Python Quiz Chatbot

A beginner-level Python multiple-choice quiz that can be used from the command line or through a FastAPI REST API.

## Run the API

Use Python 3.10 or later. From the project directory, install the dependencies and start the development server:

```bash
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

The API is available at `http://127.0.0.1:8000`. Interactive OpenAPI documentation is available at `http://127.0.0.1:8000/docs`.

## REST endpoints

All endpoints use JSON. Question responses omit the correct answer so it is not exposed before a user responds. Question IDs are stable integers from 1 to 5. The random endpoint can return the same question more than once, matching the original CLI behavior.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check whether the API is running. |
| `GET` | `/api/questions` | Get all questions and their choices. |
| `GET` | `/api/questions/random` | Get one randomly selected question. |
| `GET` | `/api/questions/{question_id}` | Get a specific question by ID. |
| `POST` | `/api/answers` | Check an answer and return feedback. |

### Question response

`GET /api/questions/random` and `GET /api/questions/{question_id}` return a question in this shape:

```json
{
  "id": 1,
  "question": "Which keyword is used to define a function in Python?",
  "options": {
    "A": "func",
    "B": "def",
    "C": "function",
    "D": "make"
  }
}
```

`GET /api/questions` returns an array of the same question objects.

### Submit an answer

Send the question ID and the selected option letter. Answer letters are case-insensitive and surrounding whitespace is ignored.

```http
POST /api/answers
Content-Type: application/json
```

```json
{
  "question_id": 1,
  "answer": "b"
}
```

Successful response (`200 OK`):

```json
{
  "question_id": 1,
  "answer": "B",
  "is_correct": true,
  "correct_answer": "B",
  "correct_option": "def"
}
```

Unknown question IDs return `404 Not Found`. An answer other than `A`, `B`, `C`, or `D`, or an invalid request body, returns `422 Unprocessable Entity`.

## Example frontend flow

1. Request `GET /api/questions/random` and render the question and its options.
2. After the user selects an option, send it with the question ID to `POST /api/answers`.
3. Use `is_correct` and `correct_option` in the response to show feedback, then request another question.

## Run the browser frontend

Start the API using the command above, then open `http://127.0.0.1:8000/frontend/` in a browser. The interface is built with plain HTML, CSS, and JavaScript in the `frontend/` directory and uses the API served by the same application.

## Run the command-line quiz

```bash
python main.py
```

Type `A`, `B`, `C`, or `D` to answer, or `Q` to quit.

## Run tests

```bash
python -m unittest discover -s tests
```