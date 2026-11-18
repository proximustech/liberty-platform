import { DataObjectValidateFunction } from "../../src/services/dataObjectValidateService";
import {
  IllegalCharactersValidationMessage,
} from "../../src/values/regular_expressions";

const schema = {
  name: {
    regexp: "^[A-Za-z ]+$",
    message: "Invalid name.",
    required: true,
    requiredMessage: "Name is required.",
  },
  code: {
    regexp: "^[0-9]+$",
    message: "Invalid code.",
    required: false,
    requiredMessage: "Code is required.",
  },
};

describe("services/dataObjectValidateService", () => {
  it("accepts a valid data object", () => {
    const result = DataObjectValidateFunction(
      { name: "Alice", code: "123" },
      schema,
    );

    expect(result).toEqual({ isValid: true, messages: [] });
  });

  it("accepts numeric values by converting them to strings", () => {
    const result = DataObjectValidateFunction({ name: "Alice", code: 123 }, schema);

    expect(result).toEqual({ isValid: true, messages: [] });
  });

  it("reports a required field when it is empty", () => {
    const result = DataObjectValidateFunction({ name: "", code: "123" }, schema);

    expect(result).toEqual({
      isValid: false,
      messages: [{ field: "name", message: "Name is required." }],
    });
  });

  it("ignores an empty optional field", () => {
    const result = DataObjectValidateFunction({ name: "Alice", code: "" }, schema);

    expect(result).toEqual({ isValid: true, messages: [] });
  });

  it("reports a value that does not match the field regexp", () => {
    const result = DataObjectValidateFunction(
      { name: "Alice1", code: "123" },
      schema,
    );

    expect(result).toEqual({
      isValid: false,
      messages: [{ field: "name", message: "Invalid name." }],
    });
  });

  it("reports illegal characters", () => {
    const result = DataObjectValidateFunction(
      { name: "Alice&Bob", code: "123" },
      {
        name: {
          regexp: "^.*$",
          message: "Invalid name.",
          required: true,
          requiredMessage: "Name is required.",
        },
      },
    );

    expect(result).toEqual({
      isValid: false,
      messages: [
        { field: "name", message: IllegalCharactersValidationMessage },
      ],
    });
  });

  it("runs the extra validation when the base validation succeeds", () => {
    const extraValidateFunction = jest.fn().mockReturnValue({
      isValid: true,
      messages: [],
    });

    DataObjectValidateFunction(
      { name: "Alice", code: "123" },
      schema,
      extraValidateFunction,
      { context: "test" },
    );

    expect(extraValidateFunction).toHaveBeenCalledWith(
      { name: "Alice", code: "123" },
      { context: "test" },
    );
  });

  it("replaces the result with the extra validation messages", () => {
    const result = DataObjectValidateFunction(
      { name: "Alice", code: "123" },
      schema,
      () => ({
        isValid: false,
        messages: [{ field: "name", message: "Name already exists." }],
      }),
    );

    expect(result).toEqual({
      isValid: false,
      messages: [{ field: "name", message: "Name already exists." }],
    });
  });

  it("does not run the extra validation when the base validation fails", () => {
    const extraValidateFunction = jest.fn().mockReturnValue({
      isValid: true,
      messages: [],
    });

    DataObjectValidateFunction(
      { name: "", code: "123" },
      schema,
      extraValidateFunction,
    );

    expect(extraValidateFunction).not.toHaveBeenCalled();
  });
});
