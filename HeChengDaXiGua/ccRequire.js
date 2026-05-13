var moduleMap = {
    "assets/internal/index.js": function assetsInternalIndexJs() {
        return require("assets/internal/index.js");
    },
    "subpackages/resources/index.js": function subpackagesResourcesIndexJs() {
        return require("subpackages/resources/index.js");
    },
    "assets/main/index.js": function assetsMainIndexJs() {
        return require("assets/main/index.js");
    }
};

window.__cocos_require__ = function(moduleName) {
    var func = moduleMap[moduleName];
    if (!func) {
        throw new Error("cannot find module " + moduleName);
    }
    return func();
};