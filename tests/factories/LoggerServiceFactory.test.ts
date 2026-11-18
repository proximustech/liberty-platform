jest.mock("../../src/services/utilities", () => ({
  PinoLogger: { create: jest.fn() },
}));

import { LoggerServiceFactory } from "../../src/factories/LoggerServiceFactory";
import { PinoLogger } from "../../src/services/utilities";

const mockCreate = PinoLogger.create as jest.Mock;

describe("factories/LoggerServiceFactory", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("creates a logger using the default PinoLogger factory", () => {
    const logger = { info: jest.fn() };
    mockCreate.mockReturnValue(logger);

    const result = LoggerServiceFactory.create();

    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(result).toBe(logger);
  });

  it("returns a supplied logger without creating a new one", () => {
    const logger = { info: jest.fn() };

    const result = LoggerServiceFactory.create(logger as any);

    expect(mockCreate).not.toHaveBeenCalled();
    expect(result).toBe(logger);
  });
});
