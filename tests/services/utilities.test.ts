jest.mock("pino", () => jest.fn());

import { PinoLogger, Random, Uuid } from "../../src/services/utilities";

const pino = require("pino") as jest.Mock;

describe("services/utilities", () => {
  describe("Uuid", () => {
    it("creates a 24 character hexadecimal id compatible with Mongo _id", () => {
      const id = Uuid.createMongoUuId();

      expect(id).toHaveLength(24);
      expect(id).toMatch(/^[0-9a-f]{24}$/);
      expect(id).not.toContain("-");
    });

    it("creates unique ids", () => {
      const ids = new Set(
        Array.from({ length: 100 }, () => Uuid.createMongoUuId()),
      );

      expect(ids.size).toBe(100);
    });
  });

  describe("Random", () => {
    it("returns a non-empty base36 string", () => {
      const value = Random.getRandomString();

      expect(value.length).toBeGreaterThan(0);
      expect(value).toMatch(/^[0-9a-z]+$/);
    });
  });

  describe("PinoLogger", () => {
    afterEach(() => {
      pino.mockReset();
    });

    it("creates a pino logger with the pretty transport", () => {
      const stream = { on: jest.fn() };
      const logger = { [Symbol.for("pino.stream")]: stream };
      pino.mockReturnValue(logger);

      const result = PinoLogger.create();

      expect(result).toBe(logger);
      expect(pino).toHaveBeenCalledWith({
        transport: {
          target: "pino-pretty",
          options: { colorize: true },
        },
      });
      expect(stream.on).toHaveBeenCalledWith("error", expect.any(Function));
    });

    it("swallows expected stream errors and rethrows unexpected ones", () => {
      const stream = { on: jest.fn() };
      pino.mockReturnValue({ [Symbol.for("pino.stream")]: stream });

      PinoLogger.create();

      const errorHandler = stream.on.mock.calls[0][1];
      expect(() => errorHandler({ code: "EIO" })).not.toThrow();
      expect(() => errorHandler({ code: "EPIPE" })).not.toThrow();
      expect(() => errorHandler({ code: "ECONNRESET" })).not.toThrow();
      expect(() => errorHandler({ code: "EACCES" })).toThrow();
    });

    it("does not fail when the logger has no stream", () => {
      pino.mockReturnValue({});

      expect(() => PinoLogger.create()).not.toThrow();
    });

    it("does not fail when the stream cannot subscribe to errors", () => {
      pino.mockReturnValue({ [Symbol.for("pino.stream")]: {} });

      expect(() => PinoLogger.create()).not.toThrow();
    });
  });
});
