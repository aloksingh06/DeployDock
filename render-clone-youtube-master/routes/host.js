const { checkAuthenticated } = require("../controllers/auth");
const {
  home,
  staticSite,
  hostStaticSite,
  message,
  webService,
  hostWebService,
  editService,
  deleteAll,
  apiUser,
  apiRepos,
  apiSites,
} = require("../controllers/host");

const router = require("express").Router();

router.get("/", checkAuthenticated, home);
router.get("/api/user", checkAuthenticated, apiUser);
router.get("/api/repos", checkAuthenticated, apiRepos);
router.get("/api/sites", checkAuthenticated, apiSites);
router.get("/static", checkAuthenticated, staticSite);
router.post("/static/static/:state", checkAuthenticated, hostStaticSite);
router.get("/message", checkAuthenticated, message);

router.get("/webService", checkAuthenticated, webService);
router.post("/webService/web/:state", checkAuthenticated, hostWebService);

router.get("/edit/:title", checkAuthenticated, editService);
router.get("/delete", checkAuthenticated, deleteAll);
module.exports = router;
