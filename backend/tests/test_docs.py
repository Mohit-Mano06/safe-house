from app.main import app

OPERATIONS = [
    (f"{method.upper()} {path}", operation)
    for path, methods in app.openapi()["paths"].items()
    for method, operation in methods.items()
]


def ref(response) -> str:
    return response["content"]["application/json"]["schema"].get("$ref", "")


def test_every_endpoint_has_a_summary_and_response_model():
    for name, operation in OPERATIONS:
        assert operation.get("summary"), name
        for code, response in operation["responses"].items():
            if code.startswith("2") and code != "204":
                assert response["content"]["application/json"]["schema"], name


def test_every_documented_error_uses_the_error_shape():
    for name, operation in OPERATIONS:
        errors = {
            code: response
            for code, response in operation["responses"].items()
            if not code.startswith("2")
        }
        assert "500" in errors, name
        for code, response in errors.items():
            assert ref(response).endswith("/ErrorResponse"), f"{name} {code}"


def test_protected_endpoints_document_auth_errors():
    for name, operation in OPERATIONS:
        if operation.get("security"):
            assert {"401", "403", "503"} <= set(operation["responses"]), name
