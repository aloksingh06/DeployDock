const userSchema = require("../models/user");
const axios = require("axios");
const request = require("request");
const extract = require("extract-zip");
const pulumi = require("@pulumi/pulumi");
const awsx = require("@pulumi/awsx");
const aws = require("@pulumi/aws");
const docker = require("@pulumi/docker");
const auto = require("@pulumi/pulumi/automation");
const fse = require("fs-extra");
const path = require("path");
const fs = require("fs");
const { exec } = require("child_process");
const { promisify } = require("util");
const { addObjectToS3 } = require("../utils/addObjectToS3");

const execAsync = promisify(exec);

// Helper function to determine content type for S3 objects
function getContentType(file) {
  if (file.endsWith(".html")) return "text/html";
  if (file.endsWith(".js")) return "application/javascript";
  if (file.endsWith(".json")) return "application/json";
  if (file.endsWith(".css")) return "text/css";
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".jpg") || file.endsWith(".jpeg")) return "image/jpeg";
  if (file.endsWith(".gif")) return "image/gif";
  if (file.endsWith(".svg")) return "image/svg+xml";
  if (file.endsWith(".woff")) return "font/woff";
  if (file.endsWith(".woff2")) return "font/woff2";
  if (file.endsWith(".ttf")) return "font/ttf";
  return "text/plain";
}

// Recursive function to upload dist folder to S3
async function uploadDistFolderToS3(distPath, bucket, bucketPrefix, filename) {
  try {
    if (!fs.existsSync(distPath)) {
      throw new Error(`Build failed: dist folder not found at ${distPath}`);
    }

    const uploadFile = (filePath, key) => {
      const object = new aws.s3.BucketObject(
        filename + "-" + key.replace(/[\/.]/g, "-"),
        {
          key: key,
          bucket: bucket,
          source: new pulumi.asset.FileAsset(filePath),
          contentType: getContentType(filePath),
        }
      );
    };

    const walkDir = (dir, prefix) => {
      const files = fs.readdirSync(dir);
      files.forEach((file) => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        const key = prefix ? prefix + "/" + file : file;

        if (stat.isDirectory()) {
          walkDir(filePath, key);
        } else {
          uploadFile(filePath, key);
        }
      });
    };

    walkDir(distPath, bucketPrefix || "");
  } catch (err) {
    console.error("Error uploading dist folder:", err);
    throw err;
  }
}

// Helper function to generate safe Pulumi stack name
function generateSafeStackName(title, githubId) {
  const safeTitle = String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, ""); // Remove leading/trailing dashes
  return `${githubId}-${safeTitle}`;
}

// Helper function to generate unique bucket name
function generateUniqueBucketName(title, githubId) {
  const safeTitle = String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  const timestamp = Date.now();
  return `${githubId}-${safeTitle}-${timestamp}`;
}

// Run build commands in project directory
async function runBuildInProject(projectPath) {
  try {
    console.log("Installing dependencies...");
    await execAsync("npm install", { cwd: projectPath, maxBuffer: 10 * 1024 * 1024 });

    console.log("Building project...");
    await execAsync("npm run build", { cwd: projectPath, maxBuffer: 10 * 1024 * 1024 });

    console.log("Build completed successfully");
  } catch (error) {
    console.error("Build error:", error);
    throw new Error(`Build failed: ${error.message}`);
  }
}

module.exports.home = async (req, res) => {
  try {
    const userData = await userSchema.find({ githubId: req.cookies.id });
    res.render("home", { userData: userData[0] });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error, " + error,
    });
  }
};

module.exports.apiUser = async (req, res) => {
  try {
    const userData = await userSchema.findOne({ githubId: req.cookies.id });
    if (!userData) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.json({ success: true, user: userData });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Internal server error, " + error });
  }
};

module.exports.apiRepos = async (req, res) => {
  try {
    const response = await axios({
      method: "get",
      url: `https://api.github.com/user/repos`,
      headers: {
        Authorization: "token " + req.cookies.access_token,
        "X-GitHub-Api-Version": "2022-11-28",
        Accept: "application/vnd.github+json",
      },
    });
    return res.json({ success: true, repos: response.data });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Internal server error, " + (error.response?.data || error.message) });
  }
};

module.exports.apiSites = async (req, res) => {
  try {
    const userData = await userSchema.findOne({ githubId: req.cookies.id });
    if (!userData) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.json({ success: true, sites: userData.sites || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Internal server error, " + error });
  }
};

module.exports.message = async (req, res) => {
  try {
    // const userData = await userSchema.find({ githubId: req.cookies.id });
    res.render("message");
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error, " + error,
    });
  }
};

module.exports.staticSite = async (req, res) => {
  try {
    //host static.ejs
    //send all the repositories of the logged in user
    axios({
      method: "get",
      url: `https://api.github.com/user/repos`,
      headers: {
        Authorization: "token " + req.cookies.access_token,
        "X-GitHub-Api-Version": "2022-11-28",
        Accept: "application/vnd.github+json",
      },
    }).then((response) => {
      res.render("staticSite", { repo: response.data, state: "new" });
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error, " + error,
    });
  }
};
module.exports.hostStaticSite = async (req, res) => {
  try {
    //fetch repo contents
    //extract the zip file
    //run build for React/Vite projects (conditionally)
    //delete the zip file
    //send everything to pulumiStatic
    await fse
      .emptyDir(path.join(__dirname, "/../userAppStatic"))
      .then(() => {
        console.log("emptied the contents of userAppStatic!");
      })
      .catch((err) => {
        console.error(err);
      });
    let { title, branch, repo, siteType, env } = req.body;
    console.log("Deploy params:", { title, branch, repo, siteType, env });
    const userData = await userSchema.find({ githubId: req.cookies.id });
    axios({
      method: "get",
      url: `https://api.github.com/repos/${userData[0].username}/${repo}/zipball/${branch}`,
      headers: {
        Authorization: "token " + req.cookies.access_token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }).then(async (response) => {
      const userApp = path.join(__dirname, "/../userAppStatic");
      const target = path.join(__dirname, "/../userAppStatic/bootstrap.zip");

      request(
        { url: response.request.res.responseUrl, encoding: null },
        function (err, resp, body) {
          if (err) throw err;
          fs.writeFile(target, body, async function (err) {
            console.log("file written!");

            await extract(target, { dir: userApp });

            fs.unlink(target, (err) => {
              if (err) console.log(err);
              console.log("deleted bootstrap.zip");
            });
            fs.readdir(userApp, async (err, data) => {
              if (err) console.log(err);
              console.log("file->", data);

              if (data.length > 1 && data[0] == "bootstrap.zip") data.shift();
              else if (data.length > 1 && data[1] == "bootstrap.zip")
                data.pop();
              
              const projectPath = path.join(__dirname, "/../userAppStatic/" + data[0]);
              
              // Write .env file if environment variables provided (only for React)
              if (siteType === "react" && env) {
                try {
                  const envFile = path.join(projectPath, ".env");
                  fs.writeFileSync(envFile, env);
                  console.log(".env file created in project root");
                } catch (envErr) {
                  console.error("Error creating .env file:", envErr);
                }
              }
              
              // Run build process only for React/Vite
              if (siteType === "react") {
                try {
                  console.log("React site detected, running build process...");
                  await runBuildInProject(projectPath);
                } catch (buildErr) {
                  console.error("Build process failed:", buildErr);
                  return res.status(500).json({
                    success: false,
                    message: "Build failed: " + buildErr.message,
                  });
                }
              } else {
                console.log("Normal static site detected, skipping build process...");
              }
              
              const nextMessageUrl = process.env.FRONTEND_URL || "http://localhost:3000/message";
              res.redirect(nextMessageUrl);

              const path1 = path.join(__dirname, "/../userAppStatic/" + data[0]);
              const path2 = path.join(
                __dirname,
                "/../userAppStatic/" +
                  data[0] +
                  "," +
                  title +
                  "," +
                  req.cookies.id +
                  "," +
                  repo +
                  "," +
                  siteType +
                  "," +
                  req.params.state
              );
              fs.rename(path1, path2, (err) => {
                if (err) console.log(err);
                console.log("renamed");
              });
              //pulumi
              const stackName = generateSafeStackName(title, req.cookies.id);
              console.log("Static site deployment - Stack name:", stackName);
              
              const stack = await auto.LocalWorkspace.createOrSelectStack({
                stackName: stackName,
                projectName: "free-hosting",
                program: pulumiStatic,
              });
              await stack.workspace.installPlugin("aws", "v4.0.0");
              await stack.up({ onOutput: console.info() });
            });
          });
        }
      );
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error, " + error,
    });
  }
};
const pulumiStatic = async () => {
  try {
    let filePath, filename, title, githubId, repo, siteType, state;
    filePath = path.join(__dirname, "/../userAppStatic/");

    fs.readdir(filePath, async function (err, files) {
      if (err) console.log(err);
      else {
        filename = files[0];
        filePath = path.join(__dirname, "/../userAppStatic/" + filename);
        const filenameParts = filename.split(",");
        title = filenameParts[1];
        githubId = filenameParts[2];
        repo = filenameParts[3];
        siteType = filenameParts[4];
        state = filenameParts[5];
        console.log("Deployment params:", { title, githubId, repo, siteType, state });
        
        // Generate unique resources for this deployment
        const bucketName = generateUniqueBucketName(title, githubId);
        console.log("Static site bucket name:", bucketName);
        console.log("Static site state:", state);
        
        // S3 bucket configuration with SPA routing support
        let siteBucket = new aws.s3.Bucket(bucketName, {
          website: {
            indexDocument: "index.html",
            errorDocument: "index.html", // SPA routing: redirect 404s to index.html
          },
          forceDestroy: true, // Allow deletion even if bucket is not empty
        });

        const publicAccessBlock = new aws.s3.BucketPublicAccessBlock(
          "public-access-block",
          {
            bucket: siteBucket.id,
            blockPublicAcls: false,
          }
        );
        console.log("Bucket created with SPA routing and forceDestroy enabled");

        // Create an S3 Bucket Policy to allow public read of all objects in bucket
        function publicReadPolicyForBucket(bucketName) {
          return {
            Version: "2012-10-17",
            Statement: [
              {
                Effect: "Allow",
                Principal: "*",
                Action: ["s3:GetObject"],
                Resource: [
                  `arn:aws:s3:::${bucketName}/*`,
                ],
              },
            ],
          };
        }

        // Set the access policy for the bucket so all objects are readable
        let bucketPolicy = new aws.s3.BucketPolicy(
          "bucketPolicy",
          {
            bucket: siteBucket.bucket,
            policy: siteBucket.bucket.apply(publicReadPolicyForBucket),
          },
          { dependsOn: publicAccessBlock }
        );
        console.log("Bucket policy created");

        siteBucket.websiteEndpoint.apply(async (websiteEndpoint) => {
          siteBucket.bucket.apply(async (bucket) => {
            // Determine upload path based on site type
            let uploadPath;
            if (siteType === "react") {
              // Upload from dist folder for React/Vite builds
              uploadPath = path.join(filePath, "dist");
              console.log("React site detected, uploading from dist folder:", uploadPath);
            } else {
              // Upload from root for normal static sites
              uploadPath = filePath;
              console.log("Normal static site detected, uploading from root:", uploadPath);
            }
            
            try {
              await uploadDistFolderToS3(uploadPath, bucket, "", title + "-" + githubId);
              console.log("Successfully uploaded files to S3");
            } catch (uploadErr) {
              console.error("Failed to upload files:", uploadErr);
              throw uploadErr;
            }
            
            if (state && state == "new") {
              await userSchema.findOneAndUpdate(
                { githubId: githubId },
                {
                  $push: {
                    sites: {
                      title: title,
                      name: bucket,
                      hostUrl: websiteEndpoint,
                      repo: repo,
                    },
                  },
                }
              );
            }
          });
          console.log("Website endpoint:", websiteEndpoint);
        });
      }
    });
  } catch (error) {
    console.error("Pulumi program error:", error);
    return {
      success: false,
      message: error,
    };
  }
};
module.exports.webService = async (req, res) => {
  try {
    axios({
      method: "get",
      url: `https://api.github.com/user/repos`,
      headers: {
        Authorization: "token " + req.cookies.access_token,
      },
    }).then((response) => {
      res.render("webService", { repo: response.data, state: "new" });
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error, " + error,
    });
  }
};
module.exports.hostWebService = async (req, res) => {
  try {
    await fse
      .emptyDir(path.join(__dirname, "/../userApp"))
      .then(() => {
        console.log("emptied the contents of userApp!");
      })
      .catch((err) => {
        console.error(err);
      });
    let { title, branch, repo, root, runtime, version, build, start, env } =
      req.body;

    console.log(runtime);
    const userData = await userSchema.find({ githubId: req.cookies.id });
    axios({
      method: "get",
      url: `https://api.github.com/repos/${userData[0].username}/${repo}/zipball/${branch}`,
      headers: {
        Authorization: "token " + req.cookies.access_token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }).then(async (response) => {
      const userApp = path.join(__dirname, "/../userApp");
      const target = path.join(__dirname, "/../userApp/bootstrap.zip");

      request(
        { url: response.request.res.responseUrl, encoding: null },
        function (err, resp, body) {
          if (err) throw err;
          fs.writeFile(target, body, async function (err) {
            console.log("file written!");

            await extract(target, { dir: userApp });

            fs.unlink(target, (err) => {
              if (err) console.log(err);
              console.log("deleted bootstrap.zip");
            });
            fs.readdir(userApp, (err, data) => {
              if (err) console.log(err);
              console.log("file->", data);

              // Fixed .env parsing: trim whitespace/\r and avoid duplicate PORT
              let envJson = [];
              const envVars = new Map();
              env.split("\n").forEach((ele) => {
                ele = ele.trim(); // Remove \r and other whitespace
                if (ele && ele.includes("=")) {
                  const [key, ...valueParts] = ele.split("=");
                  const trimmedKey = key.trim();
                  const trimmedValue = valueParts.join("=").trim();
                  if (trimmedKey) {
                    envVars.set(trimmedKey, trimmedValue); // Map prevents duplicates
                  }
                }
              });
              
              // Always inject PORT=80, overriding any existing PORT
              envVars.delete("PORT");
              envVars.set("PORT", "80");
              
              // Convert map to array
              envVars.forEach((value, key) => {
                envJson.push({ name: key, value: value });
              });

              if (data.length > 1 && data[0] == "bootstrap.zip") data.shift();
              else if (data.length > 1 && data[1] == "bootstrap.zip")
                data.pop();

              fse
                .writeJSON(
                  path.join(
                    __dirname,
                    "/../userApp/" + data[0] + "/config.json"
                  ),
                  envJson
                )
                .then(() => {
                  console.log("success!");
                })
                .catch((err) => {
                  console.error(err);
                });

              const filename = path.join(
                __dirname,
                "/../userApp/" + data[0] + "/Dockerfile"
              );
              const content = `FROM ${runtime}:${version}
COPY ${root} /app
WORKDIR /app
RUN ${build}
CMD ${start}`;
              const nextMessageUrl = process.env.FRONTEND_URL || "http://localhost:3000/message";
              res.redirect(nextMessageUrl);

              fs.writeFile(filename, content, async (err) => {
                if (err) console.log(err);
                console.log("Dockerfile created");
                const path1 = path.join(__dirname, "/../userApp/" + data[0]);
                const path2 = path.join(
                  __dirname,
                  "/../userApp/" +
                    data[0] +
                    "," +
                    title +
                    "," +
                    req.cookies.id +
                    "," +
                    repo +
                    "," +
                    req.params.state
                );
                fs.rename(path1, path2, (err) => {
                  if (err) console.log(err);
                  console.log("renamed");
                });
                
                // Pulumi deployment with unique stack name
                const stackName = generateSafeStackName(title, req.cookies.id);
                console.log("Web service deployment - Stack name:", stackName);
                
                const stack = await auto.LocalWorkspace.createOrSelectStack({
                  stackName: stackName,
                  projectName: "free-hosting",
                  program: pulumiProgram,
                });
                await stack.workspace.installPlugin("aws", "v4.0.0");
                await stack.up({ onOutput: console.info() }); //pulumi up
              });
            });
          });
        }
      );
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error, " + error,
    });
  }
};
const pulumiProgram = async () => {
  try {
    let filePath, filename, title, githubId, state, repository;

    filePath = path.join(__dirname, "/../userApp/");
    fs.readdir(filePath, async function (err, files) {
      if (err) {
        // some sort of error
        console.log(err);
      } else if (files.length > 0) {
        filename = files[0];
        filePath = path.join(__dirname, "/../userApp/" + filename);
        filename = filename.split(",");
        title = filename[1];
        githubId = filename[2];
        repository = filename[3];
        state = filename[4];

        console.log("Web service deployment - filePath:", filePath);
        console.log("Web service deployment - title:", title, "githubId:", githubId);

        const tag = githubId + "-" + title;
        console.log("Docker image tag:", tag);
        
        let repo = aws.ecr.getRepository({ name: process.env.ECR_REPO_NAME });

        await repo
          .then(async (r) => {
            const registry = pulumi
              .output(r.registryId)
              .apply(async (registryId) => {
                const credentials = await aws.ecr.getCredentials({
                  registryId,
                });
                const decodedCredentials = Buffer.from(
                  credentials.authorizationToken,
                  "base64"
                ).toString();
                const [username, password] = decodedCredentials.split(":");
                // console.log(
                //   "proxy: ",
                //   credentials.proxyEndpoint,
                //   " username: ",
                //   username,
                //   " password: ",
                //   password
                // );
                return {
                  server: credentials.proxyEndpoint,
                  username: username,
                  password: password,
                };
              });
            const image = new docker.Image(tag, {
              imageName: pulumi.interpolate`${r.repositoryUrl}:${tag}`,
              build: {
                context: filePath, // Specify the local folder with your Dockerfile and app
              },
              registry: registry,
            });

            const cluster = await aws.ecs.getCluster(
              {
                clusterName: process.env.ECS_CLUSTER_NAME,
              },
              { async: true }
            );

            console.log("ECS cluster retrieved");

            const lb = new awsx.lb.ApplicationLoadBalancer(tag, {
              securityGroups: [process.env.SECURITY_GROUP],
            });

            // FIXED: Create CloudWatch Log Group BEFORE FargateService
            // This ensures the log group exists when ECS tasks start
            let logGroup = new aws.cloudwatch.LogGroup(`${tag}-log-group`, {
              retentionInDays: 7, // Keep logs for 7 days
            });

            // FIXED: Create IAM role for ECS task execution that includes CloudWatch permissions
            // This role allows ECS tasks to create log streams and write logs
            const ecsTaskExecutionRole = new aws.iam.Role(
              `${tag}-task-execution-role`,
              {
                assumeRolePolicy: aws.iam.getPolicyDocument({
                  statements: [
                    {
                      actions: ["sts:AssumeRole"],
                      principals: {
                        type: "Service",
                        identifiers: ["ecs-tasks.amazonaws.com"],
                      },
                    },
                  ],
                }).then((pr) => pr.json),
              }
            );

            // Attach CloudWatch logs policy to task execution role
            const logsPolicy = new aws.iam.RolePolicyAttachment(
              `${tag}-logs-policy`,
              {
                role: ecsTaskExecutionRole.name,
                policyArn: aws.iam.ManagedPolicy.CloudWatchLogsFullAccess,
              }
            );

            // Attach ECR policy to task execution role (required to pull images)
            const ecrPolicy = new aws.iam.RolePolicyAttachment(
              `${tag}-ecr-policy`,
              {
                role: ecsTaskExecutionRole.name,
                policyArn: aws.iam.ManagedPolicy.AmazonEC2ContainerRegistryReadOnly,
              }
            );

            // console.log("arn--->", cluster.arn);
            const envJson = await fse.readJSON(path.join(filePath, "/config.json"));
            console.log(
              "Environment variables:",
              envJson,
              "JSON string->",
              JSON.stringify(envJson)
            );

            // FIXED: Create FargateService with proper logging configuration and dependencies
            const service = new awsx.ecs.FargateService(
              tag,
              {
                cluster: cluster.arn,
                assignPublicIp: true,
                taskDefinitionArgs: {
                  executionRole: {
                    roleArn: ecsTaskExecutionRole.arn, // FIXED: Added execution role for CloudWatch permissions
                  },
                  container: {
                    image: image.imageName, // Uses correct ECR URI format from Docker image build
                    cpu: 128,
                    memory: 2048,

                    portMappings: [
                      {
                        containerPort: 80,
                        targetGroup: lb.defaultTargetGroup,
                      },
                    ],
                    environment: envJson,
                    logConfiguration: {
                      logDriver: "awslogs",
                      options: {
                        "awslogs-group": logGroup.name, // FIXED: Use created log group
                        "awslogs-region": process.env.AWS_REGION || "eu-north-1", // FIXED: Use env var or fallback
                        "awslogs-stream-prefix": tag,
                        "awslogs-create-group": "true", // FIXED: Ensure log stream auto-creation
                      },
                    },
                  },
                },
                continueBeforeSteadyState: true,
                desiredCount: 2,
              },
              {
                // FIXED: Add explicit dependency on log group and IAM policies
                dependsOn: [logGroup, logsPolicy, ecrPolicy],
              }
            );
            lb.loadBalancer.dnsName.apply(async (dnsName) => {
              console.log(`Deployment complete - DNS name: ${dnsName}`);
              image.imageName.apply(async (imageName) => {
                if (state == "new") {
                  await userSchema.findOneAndUpdate(
                    { githubId: githubId },
                    {
                      $push: {
                        sites: {
                          title: title,
                          name: imageName,
                          hostUrl: dnsName,
                          repo: repository,
                        },
                      },
                    }
                  );
                }
              });
            });
          })
          .catch((error) => {
            console.log("Deployment error:", error);
          });
      }
    });
  } catch (error) {
    console.log("Pulumi program error:", error);
  }
};
module.exports.editService = async (req, res) => {
  try {
    const data = await userSchema.findOne(
      {
        sites: { $elemMatch: { title: req.params.title } },
      },
      { "sites.$": 1 }
    );
    if (data.sites[0].hostUrl.includes(".s3-website.")) {
      res.render("staticSite", {
        repo: data.sites[0].repo,
        state: "update",
        title: req.params.title,
      });
    } else {
      res.render("webService", {
        repo: data.sites[0].repo,

        state: "update",
        title: req.params.title,
      });
    }

    console.log(data);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error, " + error,
    });
  }
};
module.exports.deleteAll = async (req, res) => {
  try {
    console.log("Delete all deployments initiated for user:", req.cookies.id);
    
    // Note: With unique stack names per deployment, we can't destroy using a single stack name
    // Instead, we'll clear user data and require Pulumi cleanup separately
    // Or implement per-stack destruction in a separate endpoint
    
    await userSchema.updateMany({}, { $set: { sites: [] } });
    
    console.log("All user deployments cleared from database");
    console.log("Note: AWS resources should be destroyed via Pulumi stack destroy per deployment");
    
    res.redirect("/auth");
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error, " + error,
    });
  }
};
