import * as fs from "fs";
import * as path from "path";
import { newEnforcer } from "casbin";

const casbinDirectory = path.resolve(
  __dirname,
  "../../src/authorizers/casbin",
);
const modelPath = path.join(casbinDirectory, "model.conf");
const policyPath = path.join(casbinDirectory, "policy.csv");

describe("authorizers/casbin configuration", () => {
  it("ships the model and policy files", () => {
    expect(fs.existsSync(modelPath)).toBe(true);
    expect(fs.existsSync(policyPath)).toBe(true);
  });

  it("allows a granted role to perform the configured action", async () => {
    const enforcer = await newEnforcer(modelPath, policyPath);

    await expect(enforcer.enforce("alice", "data2", "write")).resolves.toBe(
      true,
    );
    await expect(enforcer.enforce("bob", "data2", "write")).resolves.toBe(
      false,
    );
  });

  it("assigns the configured subjects to their roles", async () => {
    const enforcer = await newEnforcer(modelPath, policyPath);

    await expect(enforcer.hasRoleForUser("alice", "data2_admin")).resolves.toBe(
      true,
    );
    await expect(
      enforcer.hasRoleForUser("bernard", "data2_admin"),
    ).resolves.toBe(true);
  });
});
