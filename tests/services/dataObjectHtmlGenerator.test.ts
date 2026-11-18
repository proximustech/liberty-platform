import {
  HtmlDataObjectFieldRender,
  HtmlDataObjectRender,
} from "../../src/services/dataObjectHtmlGenerator";

const baseMetadata = {
  validationRegexp: "^[a-z]+$",
  validationMessage: "Invalid value.",
  validationRequired: true,
  validationRequiredMessage: "This field is required.",
  label: "Name",
};

describe("services/dataObjectHtmlGenerator", () => {
  describe("HtmlDataObjectFieldRender", () => {
    it("renders a text input with its value, label and listener", () => {
      const html = HtmlDataObjectFieldRender(
        "user",
        "name",
        "alice",
        { ...baseMetadata, inputType: "text" },
      );

      expect(html).toContain("<label");
      expect(html).toContain("Name");
      expect(html).toContain("id='user_name'");
      expect(html).toContain("type='text'");
      expect(html).toContain("value='alice'");
      expect(html).toContain("oninput=\"user_name_listener(this)\"");
      expect(html).toContain("function user_name_listener(element)");
      expect(html).not.toContain("disabled='disabled'");
    });

    it("renders a disabled field when enabled is false", () => {
      const html = HtmlDataObjectFieldRender(
        "user",
        "name",
        "alice",
        { ...baseMetadata, inputType: "text" },
        false,
      );

      expect(html).toContain("disabled='disabled'");
    });

    it("renders a password input", () => {
      const html = HtmlDataObjectFieldRender(
        "user",
        "password",
        "secret",
        { ...baseMetadata, inputType: "password" },
      );

      expect(html).toContain("<sl-input id='user_password'");
      expect(html).toContain('type="password"');
      expect(html).toContain("password-toggle");
      expect(html).toContain("value='secret'");
    });

    it("renders a text area", () => {
      const html = HtmlDataObjectFieldRender(
        "user",
        "bio",
        "hello world",
        { ...baseMetadata, inputType: "text_area" },
      );

      expect(html).toContain("<textarea id='user_bio'");
      expect(html).toContain(">hello world</textarea>");
    });

    it("renders a switch", () => {
      const html = HtmlDataObjectFieldRender(
        "user",
        "active",
        true,
        { ...baseMetadata, inputType: "switch" },
      );

      expect(html).toContain('id="user_active"');
      expect(html).toContain('type="checkbox"');
      expect(html).toContain('role="switch"');
      expect(html).toContain("onchange=\"user_active_listener(this)\"");
    });

    it("returns an empty string for an unknown input type", () => {
      const html = HtmlDataObjectFieldRender(
        "user",
        "unknown",
        "value",
        { ...baseMetadata, inputType: "unknown" },
      );

      expect(html).toBe("");
    });
  });

  describe("HtmlDataObjectRender", () => {
    it("renders every field in the metadata using the data values", () => {
      const html = HtmlDataObjectRender(
        "user",
        { name: "alice", active: true },
        {
          name: { ...baseMetadata, inputType: "text" },
          active: { ...baseMetadata, inputType: "switch" },
        },
      );

      expect(html).toContain("id='user_name'");
      expect(html).toContain("value='alice'");
      expect(html).toContain('id="user_active"');
    });

    it("concatenates the rendered fields", () => {
      const html = HtmlDataObjectRender(
        "user",
        { first: "a", second: "b" },
        {
          first: { ...baseMetadata, inputType: "text" },
          second: { ...baseMetadata, inputType: "text" },
        },
      );

      expect(html.indexOf("user_first")).toBeLessThan(
        html.indexOf("user_second"),
      );
    });
  });
});
