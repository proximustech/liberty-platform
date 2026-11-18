jest.mock("casbin", () => ({
  newEnforcer: jest.fn(),
  Enforcer: jest.fn(),
}));

import { Enforcer, newEnforcer } from "casbin";
import { AuthorizerCasbinFile } from "../../src/services/authorizer_casbin_file";

const mockNewEnforcer = newEnforcer as jest.Mock;
const MockEnforcer = Enforcer as unknown as jest.Mock;

const createEnforcerMock = () => ({
  enforce: jest.fn(),
  getPermissionsForUser: jest.fn(),
});

describe("services/authorizer_casbin_file", () => {
  let enforcer: ReturnType<typeof createEnforcerMock>;

  beforeEach(() => {
    jest.clearAllMocks();
    enforcer = createEnforcerMock();
    MockEnforcer.mockImplementation(() => enforcer);
    mockNewEnforcer.mockResolvedValue(enforcer);
  });

  it("loads the model and policy files", async () => {
    const service = new AuthorizerCasbinFile();

    expect(MockEnforcer).toHaveBeenCalledTimes(1);
    expect(mockNewEnforcer).toHaveBeenCalledWith(
      "./src/authorizers/casbin/model.conf",
      "./src/authorizers/casbin/policy.csv",
    );

    await service.initialize();

    expect(service.enforcer).toBe(enforcer);
  });

  it("logs the authorization result and always returns false", async () => {
    const consoleLog = jest
      .spyOn(console, "log")
      .mockImplementation(() => undefined);
    const service = new AuthorizerCasbinFile();
    await service.initialize();

    enforcer.enforce.mockResolvedValue(true);
    await expect(
      service.authorize("alice", "data1", "read", {}),
    ).resolves.toBe(false);
    expect(enforcer.enforce).toHaveBeenCalledWith("alice", "data1", "read");
    expect(consoleLog).toHaveBeenCalledWith("authorization ok");

    enforcer.enforce.mockResolvedValue(false);
    await expect(
      service.authorize("bob", "data2", "write", {}),
    ).resolves.toBe(false);
    expect(consoleLog).toHaveBeenCalledWith("authorization bad");

    consoleLog.mockRestore();
  });

  it("returns the subject and role permissions concatenated", async () => {
    const service = new AuthorizerCasbinFile();
    await service.initialize();

    enforcer.getPermissionsForUser.mockImplementation(async (subject: string) =>
      subject === "alice"
        ? [["alice", "data1", "read"]]
        : [["data2_admin", "data2", "write"]],
    );

    await expect(
      service.getRoleAndSubjectPermissions("alice", "data2_admin"),
    ).resolves.toEqual([
      ["alice", "data1", "read"],
      ["data2_admin", "data2", "write"],
    ]);
    expect(enforcer.getPermissionsForUser).toHaveBeenNthCalledWith(1, "alice");
    expect(enforcer.getPermissionsForUser).toHaveBeenNthCalledWith(
      2,
      "data2_admin",
    );
  });
});
