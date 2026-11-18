jest.mock("casbin", () => ({
  newEnforcer: jest.fn(),
  Enforcer: jest.fn(),
}));

jest.mock("casbin-mongodb-adapter", () => ({
  MongoAdapter: { newAdapter: jest.fn() },
}));

jest.mock("../../src/values/config", () => ({
  Config: { CASBIN_MONGO_URI: "mongodb://unit-test:27017" },
}));

import { Enforcer, newEnforcer } from "casbin";
import { MongoAdapter } from "casbin-mongodb-adapter";
import { AuthorizerCasbinMongo } from "../../src/services/authorizer_casbin_mongo";

const mockNewEnforcer = newEnforcer as jest.Mock;
const MockEnforcer = Enforcer as unknown as jest.Mock;
const mockNewAdapter = (MongoAdapter as unknown as { newAdapter: jest.Mock })
  .newAdapter;

const createEnforcerMock = () => ({
  enforce: jest.fn(),
  getImplicitPermissionsForUser: jest.fn(),
});

describe("services/authorizer_casbin_mongo", () => {
  let enforcer: ReturnType<typeof createEnforcerMock>;
  let adapter: { loadPolicy: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    enforcer = createEnforcerMock();
    adapter = { loadPolicy: jest.fn() };
    MockEnforcer.mockImplementation(() => enforcer);
    mockNewEnforcer.mockResolvedValue(enforcer);
    mockNewAdapter.mockResolvedValue(adapter);
  });

  it("loads the Casbin model with a Mongo adapter", async () => {
    const service = new AuthorizerCasbinMongo();

    expect(service.enforcer).toBe(enforcer);

    await service.initialize();

    expect(mockNewAdapter).toHaveBeenCalledWith({
      uri: "mongodb://unit-test:27017",
      collection: "casbin",
      database: "liberty_platform",
    });
    expect(mockNewEnforcer).toHaveBeenCalledWith(
      "./src/authorizers/casbin/model.conf",
      adapter,
    );
    expect(service.enforcer).toBe(enforcer);
  });

  it("returns true when Casbin allows the request", async () => {
    const service = new AuthorizerCasbinMongo();
    enforcer.enforce.mockResolvedValue(true);

    await expect(
      service.authorize("alice", "data2", "write", {}),
    ).resolves.toBe(true);
    expect(enforcer.enforce).toHaveBeenCalledWith("alice", "data2", "write");
  });

  it("returns false when Casbin denies the request", async () => {
    const service = new AuthorizerCasbinMongo();
    enforcer.enforce.mockResolvedValue(false);

    await expect(
      service.authorize("bob", "data2", "write", {}),
    ).resolves.toBe(false);
  });

  it("returns the implicit permissions for a non-empty subject", async () => {
    const service = new AuthorizerCasbinMongo();
    enforcer.getImplicitPermissionsForUser.mockResolvedValue([
      ["alice", "data2", "write"],
    ]);

    await expect(
      service.getRoleAndSubjectPermissions("data2_admin", "alice"),
    ).resolves.toEqual([["alice", "data2", "write"]]);
    expect(enforcer.getImplicitPermissionsForUser).toHaveBeenCalledWith("alice");
  });

  it("returns no permissions for an empty subject", async () => {
    const service = new AuthorizerCasbinMongo();

    await expect(
      service.getRoleAndSubjectPermissions("data2_admin", ""),
    ).resolves.toEqual([]);
    expect(enforcer.getImplicitPermissionsForUser).not.toHaveBeenCalled();
  });
});
