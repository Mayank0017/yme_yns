sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/Fragment",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/MessageBox"

], (Controller, JSONModel, Filter, FilterOperator, Fragment, MessageToast, MessageBox) => {
    "use strict";

    return Controller.extend("com.ui5.training.ui5first.controller.Second", {
        onInit: function () {
            var oModel = this.getOwnerComponent().getModel();
            // oModel.setRefreshAfterChange(false); //the item row gets empty then it is deleted


            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("RouteSecond").attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {

            var sSalesOrderId = oEvent.getParameter("arguments").SalesOrderId;

            var sPath = "/SalesOrderHeaderSet(" + sSalesOrderId + ")";
            this.getView().bindElement({
                path: sPath,
                // parameters: {
                //     expand: "headertoitems"
                // }
            });

            var oList = this.byId("idItemList");
            var oFilter = new sap.ui.model.Filter("SalesOrderId", sap.ui.model.FilterOperator.EQ, sSalesOrderId);
            oList.getBinding("items").filter([oFilter]);

        },
        onBack: function () {
            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.navTo("RouteMain");
        },
        onDeleteItem: async function () {
            var oSelectedItem = this.byId("idItemList").getSelectedItem();
            if (!oSelectedItem) {
                sap.m.MessageToast.show("Please select an item");
                return;
            }

            var currentUser = this.getView().getModel("authModel").getProperty("/UserName");
            var creator = this.getView().getBindingContext().getProperty("UserName");

            if (currentUser !== creator) {
                MessageBox.error("Unauthorized ! The order was created by " + creator + ".");
                return;
            }

            var oModel = this.getView().getModel();
            var sPath = oSelectedItem.getBindingContext().getPath();

            var oList = this.byId("idItemList");

            // oBinding.suspend(); 
            // oList.setBusy(true);
            console.log(this.getView().getBindingContext().getPath());

            var headerPath = this.getView().getBindingContext().getPath();

            // oList.setVisible(false);
            // this.getView().setBusy(true);

            var oContainer = this.byId("idItemContainer");
            oContainer.setVisible(false);
            oContainer.setBusy(true);



            await oModel.remove(sPath, {
                success: function () {



                    // this.getView().bindElement({
                    //     path: headerPath,
                    //     parameters: {
                    //         expand: "headertoitems"
                    //     }
                    // });

                    // this.getView().setBusy(false);
                    // oList.setVisible(true);

                    oContainer.setBusy(false);
                    oContainer.setVisible(true);
                    sap.m.MessageToast.show("Item deleted successfully");



                }.bind(this),
                error: function () {


                    // oList.setVisible(true);
                    // this.getView().setBusy(false);
                    sap.m.MessageToast.show("Error while deleting item");
                }
            });


        }
        ,
        onApprove: function () {


            var oCtx = this.getView().getBindingContext();

            if (!oCtx) {
                sap.m.MessageToast.show("No sales order loaded");
                return;
            }

            var sStatus = oCtx.getProperty("Status");
            var sSalesOrderId = oCtx.getProperty("SalesOrderId");
            var sCustomerName = oCtx.getProperty("CustomerName");
            // var sToEmail = "mayanksrivastava810@gmail.com";
            var sToEmail = oCtx.getProperty("Email");

            if (sStatus === "A") {
                sap.m.MessageToast.show("Sales order is already approved");
                return;
            }
            var oModel = this.getView().getModel();

            // this.getView().setBusy(true);

            oModel.callFunction("/ApproveOrder", {
                method: "POST",
                urlParameters: {
                    SalesOrderId: sSalesOrderId
                },
                success: function () {
                    sap.m.MessageToast.show("Sales order approved successfully");


                    oModel.refresh(true);  //refreshes the entire odata model , binding context is lost and all the items are displayed 

                    this._sendEmailJS(sSalesOrderId, sCustomerName, sToEmail);

                }.bind(this),
                error: function () {
                    sap.m.MessageBox.error("Approval failed");
                }
            });
        },
        _sendEmailJS: function (sId, sName, sMail) {
            // Mapping your Template Parameters exactly as seen in your screenshot
            var oParams = {
                order_id: sId,
                customer_name: sName,
                to_email: sMail
            };

            // Using IDs from your screenshot: service_r8mu01m and template_3fonioq
            emailjs.send("service_r8mu01m", "template_3fonioq", oParams)
                .then(function (response) {
                    console.log("Email Sent!", response.status, response.text);
                }, function (error) {
                    console.error("Email Failed:", error);
                });
        },

        /************************************************************FRAGMENT**************************************************************/
        onAddItem: async function () {
            var oView = this.getView();

            var sCurrentId = oView.getBindingContext().getProperty("SalesOrderId");
            var sCurrency = oView.getBindingContext().getProperty("Currency");

            var currentUser = this.getView().getModel("authModel").getProperty("/UserName");
            var creator = this.getView().getBindingContext().getProperty("UserName");

            if (currentUser !== creator) {
                MessageBox.error("Unauthorized ! The order was created by " + creator + ".");
                return;
            }

            if (!this._oDialog) {

                this._oDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "com.ui5.training.ui5first.fragments.AddItemDialog",
                    this
                );
                oView.addDependent(this._oDialog);
            }
            this._oDialog.setTitle("Add New Item");
            this.byId("idFragSalesId").setValue(sCurrentId);
            this.byId("idFragAmount").setDescription(sCurrency);

            //not needed in this case , as we already binded the value in the fragment , can be used for other cases to send value 
            // this.byId("idFragSalesId").setValue(sCurrentId);
            this._oDialog.open();
        },

        onSaveItem: function () {
            var oQtyInput = this.byId("idFragQty");
            var oAmountInput = this.byId("idFragAmount");
            var oProdInput = this.byId("idFragProdId");

            var bError = false;

            // Check Quantity
            if (parseFloat(oQtyInput.getValue()) <= 0 || !oQtyInput.getValue()) {
                oQtyInput.setValueState("Error");
                bError = true;
            }

            // Check Amount
            if (parseFloat(oAmountInput.getValue()) <= 0 || !oAmountInput.getValue()) {
                oAmountInput.setValueState("Error");
                bError = true;
            }

            // Check Product ID
            if (!oProdInput.getValue()) {
                oProdInput.setValueState("Error");
                oProdInput.setValueStateText("Please select a product");
                bError = true;
            }

            // 3. Stop execution if any errors were found
            if (bError) {
                sap.m.MessageBox.error("Please correct the errors before saving.");
                return;
            }


            var oModel = this.getView().getModel();

            var oPayload = {
                SalesOrderId: parseInt(this.byId("idFragSalesId").getValue()),
                ProductId: this.byId("idFragProdId").getValue(),
                Quantity: parseInt(this.byId("idFragQty").getValue()),
                Amount: parseInt(this.byId("idFragAmount").getValue())
            };

            this._oDialog.setBusy(true);

            // if (this._sMode === "EDIT") {
            //     // Path logic for PUT request
            //     var sPath = oModel.createKey("/SalesOrderItemSet", {
            //         SalesOrderId: oPayload.SalesOrderId,
            //         ItemNumber: oPayload.ItemNumber
            //     });

            //     oModel.update(sPath, oPayload, {
            //         success: this._onSaveSuccess.bind(this),
            //         error: this._onSaveError.bind(this)
            //     });
            // } else {
            // Logic for POST request
            oModel.create("/SalesOrderItemSet", oPayload, {
                success: this._onSaveSuccess.bind(this),
                error: this._onSaveError.bind(this)
            });
            // }
        },
        onEdit: function () {
            var oList = this.byId("idItemList");
            var oSelectedItem = oList.getSelectedItem();

            if (!oSelectedItem) {
                sap.m.MessageToast.show("Please select an item to edit.");
                return;
            }


            var oData = oSelectedItem.getBindingContext().getObject();

            var currentUser = this.getView().getModel("authModel").getProperty("/UserName");
            var creator = this.getView().getBindingContext().getProperty("UserName");

            if (currentUser !== creator) {
                MessageBox.error("Unauthorized ! The order was created by " + creator + ".");
                return;
            }

            if (!this._oEditDialog) {
                this._oEditDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "com.ui5.training.ui5first.fragments.EditItemDialog",
                    this
                );
                this.getView().addDependent(this._oEditDialog);
            }
            this.byId("idEditFragItemNo").setEditable(false);
            this.byId("idEditFragSalesId").setEditable(false);

            this.byId("idEditFragSalesId").setValue(oData.SalesOrderId);
            this.byId("idEditFragItemNo").setValue(oData.ItemNumber);
            this.byId("idEditFragProdId").setValue(oData.ProductId);
            this.byId("idEditFragQty").setValue(oData.Quantity);
            this.byId("idEditFragAmount").setValue(oData.Amount);

            this._oEditDialog.open();
        },

        _onSaveSuccess: function () {
            this._oDialog.setBusy(false);
            this._oDialog.close();
            sap.m.MessageToast.show("Created!");
            this.byId("idItemList").getBinding("items").refresh();
        },

        _onSaveError: function (oError) {
            this._oDialog.setBusy(false);
            sap.m.MessageBox.error("Operation failed. Please check backend logs.");
        },

        onCloseDialog: function () {
            this._oDialog.close();
            // Clear all fields including Amount

            this.byId("idFragSalesId").setValue("");
            this.byId("idFragQty").setValue("");
            this.byId("idFragProdId").setValue("");
            this.byId("idFragAmount").setValue("");

            this.byId("idFragQty").setValueState("None");
            this.byId("idFragAmount").setValueState("None");
            this.byId("idFragProdId").setValueState("None");
        },

        onCloseEditDialog: function () {
            this._oEditDialog.close();
            this.byId("idEditFragSalesId").setValue("");
            this.byId("idEditFragQty").setValue("");
            this.byId("idEditFragItemNo").setValue("");
            this.byId("idEditFragProdId").setValue("");
            this.byId("idEditFragAmount").setValue("");

            this.byId("idEditFragQty").setValueState("None");
            this.byId("idEditFragAmount").setValueState("None");
            this.byId("idEditFragProdId").setValueState("None");
        },
        onSaveEditItem: function () {
            var oQtyInput = this.byId("idEditFragQty");
            var oAmountInput = this.byId("idEditFragAmount");
            var oProdInput = this.byId("idEditFragProdId");

            var bError = false;

            // Check Quantity
            if (parseFloat(oQtyInput.getValue()) <= 0 || !oQtyInput.getValue()) {
                oQtyInput.setValueState("Error");
                bError = true;
            }

            // Check Amount
            if (parseFloat(oAmountInput.getValue()) <= 0 || !oAmountInput.getValue()) {
                oAmountInput.setValueState("Error");
                bError = true;
            }

            // Check Product ID
            if (!oProdInput.getValue()) {
                oProdInput.setValueState("Error");
                oProdInput.setValueStateText("Please select a product");
                bError = true;
            }

            // 3. Stop execution if any errors were found
            if (bError) {
                sap.m.MessageBox.error("Please correct the errors before saving.");
                return;
            }


            var oModel = this.getView().getModel();

            var oPayload = {
                SalesOrderId: parseInt(this.byId("idEditFragSalesId").getValue()),
                ItemNumber: parseInt(this.byId("idEditFragItemNo").getValue()),
                ProductId: this.byId("idEditFragProdId").getValue(),
                Quantity: parseInt(this.byId("idEditFragQty").getValue()),
                Amount: parseInt(this.byId("idEditFragAmount").getValue())
            };

            this._oEditDialog.setBusy(true);

            // Path logic for PUT request
            var sPath = oModel.createKey("/SalesOrderItemSet", {
                SalesOrderId: oPayload.SalesOrderId,
                ItemNumber: oPayload.ItemNumber
            });

            oModel.update(sPath, oPayload, {
                success: this._onSaveEditSuccess.bind(this),
                error: this._onSaveEditError.bind(this)
            });
        },
        _onSaveEditSuccess: function () {
            this._oEditDialog.setBusy(false);
            this._oEditDialog.close();
            sap.m.MessageToast.show("Edited!");
            this.byId("idItemList").getBinding("items").refresh();
        },

        _onSaveEditError: function (oError) {
            this._oEditDialog.setBusy(false);
            sap.m.MessageBox.error("Operation failed. Please check backend logs.");
        },

        /******************************************product Value help***************************************************************************************/

        onProductVH: function (oEvent) {

            //*************to store the input field that called the f4 (either from add/edit fragment)******* */
            this._oProductSource = oEvent.getSource();

            if (!this._pProductVHDialog) {
                this._pProductVHDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "com.ui5.training.ui5first.fragments.ProductVH",
                    this
                );
                this.getView().addDependent(this._pProductVHDialog);
            }
            this._pProductVHDialog.open();

            // Hide the search field using the ID found in Diagnostics Tool
            var oSearchField = sap.ui.core.Fragment.byId(this.getView().getId(), "idProductHelpDialog-searchField");
            if (oSearchField) {
                oSearchField.setVisible(false);
            }
        },
        onProductValueHelpConfirm: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                var sProductID = oSelectedItem.getTitle();
                // Use the context directly to set the property

                if (this._oProductSource) {
                    this._oProductSource.setValue(sProductID);
                }


            }
        },
        onValidatePositiveNumber: function(oEvent) {
            var oInput = oEvent.getSource();
            var sValue = oInput.getValue();
            
            if (isNaN(sValue)) {
                oInput.setValueState("Error");
                return;
            }

            var fValue = parseFloat(sValue);

            if (fValue <= 0) {
                oInput.setValueState("Error");
                oInput.setValueStateText("Value must be greater than 0");
                
            } else {
                oInput.setValueState("None"); // Valid
            }
            
            if (sValue === "") {
                oInput.setValueState("Error"); 
                // oInput.setValueStateText("Gross amount cannot be empty");
            }
        },

        /*****************************************************Attachment**************************************************************************** */

        onDeleteAttachment: function(oEvent) {
            var currentUser = this.getView().getModel("authModel").getProperty("/UserName");
            var creator = this.getView().getBindingContext().getProperty("UserName");

            if (currentUser !== creator) {
                MessageBox.error("Unauthorized ! The order was created by " + creator + ".");
                return;
            }
            
            var oModel = this.getView().getModel();
            var oListItem = oEvent.getParameter("listItem");
            var sPath = oListItem.getBindingContext().getPath();

            oModel.remove(sPath, {
                success: function () {
                    sap.m.MessageToast.show("File deleted successfully.");
                },
                error: function (oError) {
                    sap.m.MessageToast.show("Error deleting file. Please try again.");
                }
            });
        }
    });
});