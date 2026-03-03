const express = require("express");
const loginRouter = express.Router();

const { loginController } = require("../controllers/auth/loginController");
const { autoAuthController } = require("../controllers/auth/autoAuth.controller");
const { autoAuthService } = require("../services/auth/autoAuth.service");

//loginRouter.post("/login", loginController); 
loginRouter.post("/login", autoAuthController);
loginRouter.get("/login", autoAuthController); 
module.exports = loginRouter;
