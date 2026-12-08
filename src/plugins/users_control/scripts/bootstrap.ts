import { Db } from "mongodb";

import { AuthorizerCasbinMongo as AuthorizerCasbin } from "../../../services/authorizer_casbin_mongo";

import { MongoService } from "../services/MongoService";
import { UserDataObject } from "../dataObjects/UserDataObject";
import { RoleDataObject } from "../dataObjects/RoleDataObject";

import { UserServiceFactory } from "../factories/UserServiceFactory";
import { RoleServiceFactory } from "../factories/RoleServiceFactory";

const dataBaseName = "liberty_platform";
const usersCollectionName = "users";
const rolesCollectionName = "roles";

const adminEmail = "admin@admin.com";
const adminPassword = "5ib!6DJej@R7djf";
const administratorRoleName = "Administrator";

async function listCollectionNames(dataBase: Db): Promise<string[]> {
  const collections = await dataBase.listCollections().toArray();

  return collections.map((collection) => collection.name);
}

async function createCollection(dataBase: Db, collectionName: string) {
  try {
    await dataBase.createCollection(collectionName);
  } catch (error: any) {
    // 48 = NamespaceExists, the collection is already there
    if (error?.code !== 48) {
      throw error;
    }
  }
}

function describeMongoError(error: any): string {
  const details = error?.message ?? String(error);

  if (
    error?.name === "MongoServerSelectionError" ||
    error?.name === "MongoNetworkError" ||
    error?.name === "MongoTimeoutError"
  ) {
    return [
      "Could not connect to MongoDB.",
      "Check that the server is running and that",
      "'AUTHENTICATOR_USER_PASSWORD_PLUGIN_MONGO_URI' is correct.",
      "",
      `Details: ${details}`,
    ].join("\n");
  }

  if (error?.code === 18) {
    return [
      "MongoDB authentication failed.",
      "Check the credentials in 'AUTHENTICATOR_USER_PASSWORD_PLUGIN_MONGO_URI'.",
      "",
      `Details: ${details}`,
    ].join("\n");
  }

  if (error?.code === 13) {
    return [
      `The MongoDB user has insufficient privileges to provision database '${dataBaseName}'.`,
      "It needs at least the createCollection, listCollections, find, insert and update actions.",
      "For example, grant it the 'readWrite' role on that database:",
      "",
      "  use admin",
      `  db.grantRolesToUser("<user>", [{ role: "readWrite", db: "${dataBaseName}" }])`,
      "",
      `Details: ${details}`,
    ].join("\n");
  }

  return [
    `Unexpected error while provisioning database '${dataBaseName}'.`,
    "",
    `Details: ${details}`,
  ].join("\n");
}

async function main(): Promise<number> {
  let userPermissions = [
    ["", "users_control.role", "read"],
    ["", "users_control.role", "write"],
    ["", "users_control.user", "read"],
    ["", "users_control.user", "write"],
  ];

  let mongoService = new MongoService();
  let dataBase = mongoService.getMongoClient().db(dataBaseName);

  try {
    const collectionNames = await listCollectionNames(dataBase);

    // An existing users collection means the platform was already
    // bootstrapped, so there is nothing to do.
    if (collectionNames.includes(usersCollectionName)) {
      console.log(
        ">>> BOOTSTRAP: Users collection already exists, skipping bootstrap.",
      );
      return 0;
    }

    // Fresh install (or incomplete database): create the database and its
    // collections. Creating the first collection implicitly creates the
    // database in MongoDB.
    await createCollection(dataBase, usersCollectionName);
    await createCollection(dataBase, rolesCollectionName);

    let userService = UserServiceFactory.create(
      "users_control",
      userPermissions,
    );
    let roleService = RoleServiceFactory.create(
      "users_control",
      userPermissions,
    );

    let role = new RoleDataObject();
    role.name = administratorRoleName;
    let roleUuid = await roleService.create(role);

    let user = new UserDataObject();
    user.role_uuid = roleUuid;
    user.email = adminEmail;
    user.password = adminPassword;
    user.name = "User";
    user.last_name = "Administrator";

    user.uuid = await userService.create(user, false);

    const permissions: any = [
      { resource: "users_control.user", permission: "read" },
      { resource: "users_control.user", permission: "write" },
      { resource: "users_control.role", permission: "read" },
      { resource: "users_control.role", permission: "write" },
    ];

    const authorizer: AuthorizerCasbin = new AuthorizerCasbin();
    await authorizer.initialize();
    for (let index = 0; index < permissions.length; index++) {
      const permission = permissions[index];
      await authorizer.enforcer.addPolicy(
        roleUuid,
        permission.resource,
        permission.permission,
      );
    }

    await authorizer.enforcer.addGroupingPolicy(user.uuid, user.role_uuid);

    console.log(">>> BOOTSTRAP: Successful !!!");
    return 0;
  } catch (error: any) {
    console.error(describeMongoError(error));
    return 1;
  } finally {
    await mongoService.dispose();
  }
}

main()
  .then((exitCode) => process.exit(exitCode))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
