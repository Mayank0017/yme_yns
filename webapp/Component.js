sap.ui.define([
    "sap/ui/core/UIComponent",
    "com/ui5/training/ui5first/model/models"
], (UIComponent, models) => {
    "use strict";

    return UIComponent.extend("com.ui5.training.ui5first.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            jQuery.sap.includeStyleSheet("css/style.css");


            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            var oAuthModel = new sap.ui.model.json.JSONModel({
                UserName: "" 
            });
            this.setModel(oAuthModel, "authModel");

            this._loadUserInfo();

            this.getRouter().initialize();
        }, 

        _loadUserInfo: function() {
            var oModel = this.getModel(); 
            var oAuthModel = this.getModel("authModel");

            oModel.read("/UserInfoSetSet", {
                success: function(oData) {
                    if (oData.results && oData.results.length > 0) {
                        oAuthModel.setProperty("/UserName", oData.results[0].UserName);
                    }
                },
                error: function() {
                    console.error("Failed to fetch user information.");
                }
            });
            console.log('hi')
        }
    });
});