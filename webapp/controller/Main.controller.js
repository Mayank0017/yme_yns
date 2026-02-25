sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox"
], (Controller, JSONModel, Filter, FilterOperator, MessageBox) => {
    "use strict";

    return Controller.extend("com.ui5.training.ui5first.controller.Main", {
        onInit() {

            var oStatsModel = new JSONModel({
                totalCount: 0,
                pendingCount: 0,
                approvedCount: 0
            });
            this.getView().setModel(oStatsModel, "stats");

            // Attach to the list's update event to recalculate stats automatically
            var oList = this.byId("idSalesList");
            oList.attachUpdateFinished(() => {
                this._updateStatistics();
            });

            /***********************************************************model for the deep create*****************************************************************/

            var oLocalData = {
                newOrder: {
                    // Header Fields
                    CustomerName: "",
                    GrossAmount: "",
                    Currency: "",
                    Email: "",
                    // Navigation Property (MUST match SEGW exactly)
                    headertoitems: []
                }
            };
            var oLocalModel = new JSONModel(oLocalData);
            this.getView().setModel(oLocalModel, "createModel");

            /**********************************************************sorting the list*********************************************************** */


        },



        _updateStatistics: function () {
            var oList = this.byId("idSalesList");
            var aItems = oList.getBinding("items").getContexts();

            var iTotal = aItems.length;
            var iApproved = 0;
            var iPending = 0;

            aItems.forEach(function (oContext) {
                var sStatus = oContext.getProperty("Status");
                if (sStatus === "A") {
                    iApproved++;
                } else {
                    iPending++;
                }
            });

            // Update the stats model - UI updates automatically!
            var oStatsModel = this.getView().getModel("stats");
            oStatsModel.setData({
                totalCount: iTotal,
                pendingCount: iPending,
                approvedCount: iApproved
            });
        },

        onSearch: function (oEvent) {

            var sQuery;
            if (oEvent) {
                //for typing in the search field 
                sQuery = oEvent.getParameter("newValue");
            }
            else {
                //for manual call
                sQuery = this.getView().byId("searchField").getValue();

            }

            var aFilters = [];

            if (sQuery !== "") {

                var oFilterCustomer = new Filter("CustomerName", FilterOperator.Contains, sQuery);
                aFilters.push(oFilterCustomer);
            }

            // 3. Get the list and its binding
            var oList = this.byId("idSalesList");
            var oBinding = oList.getBinding("items");

            // 4. Apply the filter to the binding
            oBinding.filter(aFilters);
        },

        onSelectionChange: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("listItem");
            var bSelected = !!oSelectedItem;

            // Enable or disable the delete button
            this.byId("idDeleteButton").setEnabled(bSelected);
        },

        onDeleteOrder: function () {
            var oList = this.byId("idSalesList");
            var oSelectedItem = oList.getSelectedItem();

            if (!oSelectedItem) {
                sap.m.MessageToast.show("Please select a sales order");
                return;
            }
            var oModel = this.getView().getModel();
            var sPath = oSelectedItem.getBindingContext().getPath();


            var currentUser = this.getView().getModel("authModel").getProperty("/UserName");
            var creator = oSelectedItem.getBindingContext().getProperty("UserName");

            if (currentUser !== creator) {
                MessageBox.error("Unauthorized ! The order was created by " + creator + ".");
                return;
            }

            oModel.remove(sPath, {
                success: function () {
                    sap.m.MessageToast.show("Sales order deleted");
                },
                error: function () {
                    sap.m.MessageToast.show("Failed to delete sales order");
                }
            });

            this.getView().byId("idDeleteButton").setEnabled(false);
        },

        onItemSelected: function (oEvent) {
            // console.log("hello");
            var SalesOrderId = oEvent.getParameter("listItem").getBindingContext().getProperty("SalesOrderId");
            console.log(SalesOrderId);

            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.navTo("RouteSecond", {
                SalesOrderId: SalesOrderId
            }
            );

        },
        onFilterSelect: function (oEvent) {
            var sKey = oEvent.getParameter("key");
            var oList = this.byId("idSalesList");
            var oBinding = oList.getBinding("items");
            var aFilters = [];

            if (sKey === "A") {
                // Filter for Approved (Status 'A')
                aFilters.push(new Filter("Status", FilterOperator.EQ, "A"));
            } else if (sKey === "N") {
                // Filter for New (Anything other than 'A' or explicit 'N')
                aFilters.push(new Filter("Status", FilterOperator.NE, "A"));
            }
            else if (sKey === "My") {
                var currentUser = this.getView().getModel("authModel").getProperty("/UserName");
                aFilters.push(new Filter("UserName", FilterOperator.EQ, currentUser));
            }

            // Apply the filter (empty array clears filters for "All")
            oBinding.filter(aFilters);
        },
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


        /*****************************************create deep sales order *************************************************************************/

        onOpenCreateDialog: function () {
            var oView = this.getView();
            var oCreateModel = oView.getModel("createModel");

            // 1. Reset the Local JSONModel to a blank state
            var oBlankData = {
                CustomerName: "",
                GrossAmount: "",
                Currency: "",
                Email: "",
                headertoitems: []
            };
            oCreateModel.setProperty("/newOrder", oBlankData);


            if (!this._oCreateDialog) {
                this._oCreateDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "com.ui5.training.ui5first.fragments.CreateOrder",
                    this
                );
                oView.addDependent(this._oCreateDialog);
            }

            this._oCreateDialog.setTitle("Enter the Order Details");
            // 3. Open the Dialog
            this._oCreateDialog.open();
        },

        onAddNewRow: function () {
            var oModel = this.getView().getModel("createModel");
            var aItems = oModel.getProperty("/newOrder/headertoitems");

            aItems.push({
                // SalesOrderId: oModel.getProperty("/newOrder/SalesOrderId"),
                ProductId: "",
                Quantity: 0,
                Amount: 0
            });

            oModel.setProperty("/newOrder/headertoitems", aItems);
        },

        onConfirmDeepCreate: function () {
            var oODataModel = this.getView().getModel();
            var oPayload = this.getView().getModel("createModel").getProperty("/newOrder");

            // oPayload.SalesOrderId = parseInt(oPayload.SalesOrderId) ;
            oPayload.GrossAmount = parseInt(oPayload.GrossAmount);

            if (parseFloat(oPayload.GrossAmount) <= 0 || !oPayload.GrossAmount) {
                sap.m.MessageBox.error("Header Gross Amount must be greater than 0.");
                return;
            }

            var aItems = oPayload.headertoitems;

            if (aItems.length === 0) {
                sap.m.MessageBox.error("Please add at least one item.");
                return;
            }
            for (var i = 0; i < aItems.length; i++) {
                var item = aItems[i];
                var iRowNo = i + 1; // For user-friendly error message

                // Check Quantity
                if (parseFloat(item.Quantity) <= 0 || !item.Quantity) {
                    sap.m.MessageBox.error("Row " + iRowNo + ": Quantity must be greater than 0.");
                    return; // STOP
                }

                // Check Amount
                if (parseFloat(item.Amount) <= 0 || !item.Amount) {
                    sap.m.MessageBox.error("Row " + iRowNo + ": Amount must be greater than 0.");
                    return; // STOP
                }

                // Check Product ID (ensure they didn't leave it blank)
                if (!item.ProductId) {
                    sap.m.MessageBox.error("Row " + iRowNo + ": Please select a Product.");
                    return; // STOP
                }
            }

            // oPayload.headertoitems.forEach(function(item) {
            //     // item.ItemNumber = parseInt(item.ItemNumber) || 0;
            //     item.Quantity = parseInt(item.Quantity) || 0;
            //     item.Amount = parseInt(item.Amount) || 0;
            //     item.Item
            // });

            oPayload.GrossAmount = parseInt(oPayload.GrossAmount);

            this.getView().setBusy(true);

            oODataModel.create("/SalesOrderHeaderSet", oPayload, {
                success: function (oData) {
                    this.getView().setBusy(false);
                    sap.m.MessageToast.show("Order " + oData.SalesOrderId + " created!");
                    this.onCloseCreateDialog();
                }.bind(this),
                error: function (oError) {
                    this.getView().setBusy(false);
                    sap.m.MessageBox.error("Deep Create Failed. Check property names.");
                }.bind(this)
            });
        },

        onCloseCreateDialog: function () {
            this._oCreateDialog.close();
            this.getView().byId("idHeaderGrossAmount").setValueState("None");


        },
        onLogout: function () {
            var oView = this.getView();
            var oAuthModel = oView.getModel("authModel");

            sap.m.MessageBox.confirm("Are you sure you want to log out?", {
                title: "Confirm Logout",
                actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
                onClose: function (sAction) {
                    if (sAction === sap.m.MessageBox.Action.OK) {

                        // 1. Clear the local Auth Model immediately
                        if (oAuthModel) {
                            oAuthModel.setProperty("/UserName", "");
                        }

                        // 2. Clear SSO cookies via SAP standard service
                        $.ajax({
                            type: "GET",
                            url: "/sap/public/bc/icf/logoff"
                        }).done(function () {

                            // 3. Clear Authentication Cache for different browsers
                            if (!document.execCommand("ClearAuthenticationCache")) {

                                // "Dummy" call to overwrite browser's stored credentials
                                $.ajax({
                                    type: "GET",
                                    url: "/sap/opu/odata/sap/Z103_SO_SRV_SRV/",
                                    username: 'dummy',
                                    password: 'dummy',
                                    statusCode: {
                                        401: function () {
                                            // 4. Final step: Redirect and wipe history
                                            window.location.href = "/sap/bc/ui5_ui5/sap/zui5first/index.html";
                                        }
                                    }
                                });
                            } else {
                                window.location.href = "/sap/bc/ui5_ui5/sap/zui5first/index.html";
                            }
                        });
                    }
                }.bind(this) // Crucial to keep 'this' context for getModel()
            });
        },

        //value help for product id 
        onProductValueHelp: function (oEvent) {
            if (!this._pProductHelpDialog) {
                this._pProductHelpDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "com.ui5.training.ui5first.fragments.ProductVH",
                    this
                );
                this.getView().addDependent(this._pProductHelpDialog);
            }
            this._pProductHelpDialog.open();

            // Hide the search field using the ID found in Diagnostics Tool
            var oSearchField = sap.ui.core.Fragment.byId(this.getView().getId(), "idProductHelpDialog-searchField");
            if (oSearchField) {
                oSearchField.setVisible(false);
            }

            //to get the exact line item where the f4 is clicked 
            this._oInputSource = oEvent.getSource();
        },

        onProductValueHelpConfirm: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                var sProductID = oSelectedItem.getTitle();
                // Use the context directly to set the property
                var oContext = this._oInputSource.getBindingContext("createModel");
                oContext.setProperty("ProductId", sProductID); // No need for getPath() + "/"


            }
        },
        onDeleteItem: function (oEvent) {
            var oModel = this.getView().getModel("createModel");
            var sPath = oEvent.getSource().getBindingContext("createModel").getPath(); //"/newOrder/headertoitems/2"

            var iIndex = parseInt(sPath.split("/").pop());
            var aItems = oModel.getProperty("/newOrder/headertoitems");

            // 3. Remove 1 item at that specific index
            aItems.splice(iIndex, 1);
            oModel.setProperty("/newOrder/headertoitems", aItems);
        },


        /*****************************************************UPLOAD Excel********************************************************/
        onOpenUploadDialog: function () {
            if (!this._pUploadDialog) {
                this._pUploadDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "com.ui5.training.ui5first.fragments.ExcelUploadDialog",
                    this
                );
                this.getView().addDependent(this._pUploadDialog);
            }

            // 3. Open the Dialog
            this._pUploadDialog.open();
        },
        onCloseUploadDialog: function () {
            this._pUploadDialog.close();
        },

        onFileChange: function (oEvent) {
            var oFile = oEvent.getParameter("files")[0];
            var reader = new FileReader();

            reader.onload = function (e) {
                var data = new Uint8Array(e.target.result);
                var workbook = XLSX.read(data, { type: 'array' });
                var worksheet = workbook.Sheets[workbook.SheetNames[0]];

                // This stores the FLAT rows from Excel
                this._excelData = XLSX.utils.sheet_to_json(worksheet);
            }.bind(this);

            reader.readAsArrayBuffer(oFile);
        },

        onUploadExecute: function () {
            if (!this._excelData) {
                sap.m.MessageToast.show("Please select a file first.");
                return;
            }
            var aOrdersToCreate = this._groupExcelData(this._excelData);
            var oModel = this.getView().getModel();
            oModel.setUseBatch(false);

            this.getView().setBusy(true);

            // Loop through each grouped order and call Create
            aOrdersToCreate.forEach(function (oPayload, index) {
                oModel.create("/SalesOrderHeaderSet", oPayload, {
                    // groupId: "changes",
                    success: function () {
                        if (index === aOrdersToCreate.length - 1) {
                            oModel.setUseBatch(true);
                            this.getView().setBusy(false);
                            sap.m.MessageToast.show("Bulk Upload Complete!");
                            this.onCloseUploadDialog();
                        }
                    }.bind(this),
                    error: function () {
                        oModel.setUseBatch(true);
                        this.getView().setBusy(false);
                        sap.m.MessageBox.error("Error creating order: " + oPayload.SalesOrderId);
                    }.bind(this)
                });
            }, this);

            // oModel.submitChanges({
            //     groupId: "changes"
            // });


        },

        _groupExcelData: function (flatData) {
            var grouped = flatData.reduce(function (acc, row) {
                // 'row' properties match your Excel column names exactly
                var id = parseInt(row.SalesOrderId);

                if (!acc[id]) {
                    // Create the Header structure
                    acc[id] = {
                        SalesOrderId: id,
                        CustomerName: row.CustomerName,
                        GrossAmount: row.GrossAmount,
                        Currency: row.Currency,
                        Email: row.Email,
                        headertoitems: [] // Navigation property name from your OData
                    };
                }

                // Push the Item details into the ToItems array
                acc[id].headertoitems.push({
                    SalesOrderId: id, // Often required by the backend in items too
                    ItemNumber: row.ItemNumber.toString(),
                    ProductId: row.ProductId,
                    Quantity: row.Quantity,
                    Amount: row.Amount
                });

                return acc;
            }, {});

            // Convert the object map into an array for the loop/batch
            return Object.values(grouped);
        },


        /***********************************************value help ************************************************************************** */

        onCustomerValueHelp: function (oEvent) {
            // 1. Create the fragment if it doesn't exist
            if (!this._pCustomerHelpDialog) {
                this._pCustomerHelpDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "com.ui5.training.ui5first.fragments.CustomerVH",
                    this
                );
                this.getView().addDependent(this._pCustomerHelpDialog);
            }
            // 2. Open the dialog
            this._pCustomerHelpDialog.open();

            //to make the searchfield in the select dialog ias invisible 

            var oSearchField = sap.ui.core.Fragment.byId(this.getView().getId(), "idCustomerHelpDialog-searchField");

            if (oSearchField) {
                oSearchField.setVisible(false);
            }
        },

        onValueHelpConfirm: function (oEvent) {
            // 3. Get the selected item's title (CustomerName)
            console.log(oEvent);
            var oSelectedItem = oEvent.getParameter("selectedItem");
            if (!oSelectedItem) {
                return;
            }
            var sSelectedCustomer = oSelectedItem.getTitle();

            // 4. Set the value in the search field
            this.byId("searchField").setValue(sSelectedCustomer);

            // 5. Trigger the actual search/filter logic
            this.onSearch();
        },

        /***********************************************************Checks******************************************************* */
        onValidatePositiveNumber: function (oEvent) {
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
                oInput.setValueStateText("Gross amount cannot be empty");
            }
        }

    });
});