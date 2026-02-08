Ext.define('Ext.chart.theme.DailyStockChart',{extend:'Ext.chart.theme.Base',
constructor:function(config){
	this.callParent([{axisLabelLeft:{font:'10px Arial'},
	axisLabelBottom:{font:'10px Arial'}}]);
}});

Ext.define('bource.Chart',{extend:'Ext.chart.Chart',
constructor:function(config){
	var me=this;
	config=config||{};
	Ext.apply(this,config||{});
	config["border"]=false;
	config["shadow"]=false;
	config["useNull"]=true;
	//this.minTime=((this.ispreviousClose)?"10:00":"09:30");
	this.minTime="10:00";
	this.maxTime="14:30";
	this.fildsGrid=new Array();
	this.addColGrid('time','int');
	this.addColGrid('value','float');
	this.addColGrid('previousClose','float');
	config["defineModel"]=true;
	config["theme"]="DailyStockChart";
	config["cls"]='dailyStockChart';
	Ext.define("IndexLastTransaction",{extend:'Ext.data.Model',
	fields:me.fildsGrid});
	// store
	config["store"]={model:"IndexLastTransaction"};
	// axes
	config["axes"]=[];
	config["axes"][0]={type:'Numeric',
	position:'left',
	applyData:function(){
		try {
			if(me.chartDataConfx) {
				this.minimum=me.chartDataConfx.from;
				this.maximum=me.chartDataConfx.to;
				return me.chartDataConfx;
			} else {
				this.callParent();
				var cal=this.calcEnds();
				return cal;
			}
		} catch(err) {
			alert(err);
		}
	},
	fields:['value','previousClose'],
	grid:{odd:{opacity:0, fill:'#DDE2EC', stroke:'#bbb', 'stroke-width':0.5}}
	,label:{font:'10px Arial',contrast : true}};
	
	config["axes"][1]={type:'Numeric',
	position:'bottom',
	fields:['time'],
	applyData:function(){
		try {
			if(!me.chartDataConf) {
				me.chartDataConf=ceateSensibleValueStepsCal([],me.dataDateFormat,me.minTime,me.maxTime);
			}
			this.minimum=me.chartDataConf.from;
			this.maximum=me.chartDataConf.to;
			return me.chartDataConf;
		} catch(err) {
			alert(err);
			return me.chartDataConf;
		}
	},
	label:{font:'10px Arial',renderer:function(val){
		return timeFormatter(val,'H:i');
	}}};
	// gradients
	config["gradients"]=[];
	
	config["gradients"][0]={
			id: 'gradientId5',
			angle: 90,
			stops: {
				0: { color: '#555' },
				70: { color: '#ddd' }
			}
	};
	
	config["gradients"][1]={
			id: 'gradientId6',
			angle: 0,
			stops: {
				0: { color: '#590' },
				20: { color: '#599' },
				100: { color: '#ddd' }
			}
	};
	// series
	config["series"]=[];
	if (isIE () == 8) {
		 // IE8 code
		config["series"][0]={type:'line',
				/*fill:((this.ispreviousClose)?true:false),*/
				fill:true,
				showMarkers:false,
				style: {
					fill:'#ddd',
					opacity: 1,
					stroke: '#4673A8',
			        'stroke-width': 1
			    },
			    markerConfig:{radius:1, size:1},
				xField:'time',
				yField:'value',
				tips:{trackMouse:true,
				width:85,
				height:20,
				renderer:function(storeItem,item){
					time=timeFormatter(item.value[0],me.dataDateFormat);
					//if(time.substring(6,8)=='00')
						time=time.substring(0,5);
					var title=time+", "+formatValNum(item.value[1]);
					this.setTitle("<span style='font-size:9px;font-weight: normal;'>"+title+"</span>");
				}},
				axis:['left','bottom']};
		} else {
			config["series"][0]={type:'line',
					/*fill:((this.ispreviousClose)?true:false),*/
					fill:true,
					showMarkers:false,
					style: {
				        stroke: '#4673A8',
				        'stroke-width': 1,
				        opacity:0.7,
				        fill:'url(#gradientId5)'
				    },
				    markerConfig:{radius:1, size:1},
					xField:'time',
					yField:'value',
					tips:{trackMouse:true,
					width:85,
					height:20,
					renderer:function(storeItem,item){
						time=timeFormatter(item.value[0],me.dataDateFormat);
						//if(time.substring(6,8)=='00')
							time=time.substring(0,5);
						var title=time+", "+formatValNum(item.value[1]);
						this.setTitle("<span style='font-size:9px;font-weight: normal;'>"+title+"</span>");
					}},
					axis:['left','bottom']};
		}
	
	if(this.ispreviousClose) {
		config["series"][1]={type:'line',
		axis:['left','bottom'],
		style: {
	    	stroke: '#FF3333', 
	    	'stroke-dasharray': [9,5], //ignored in browsers that don't support SVG (and IE9)..
	        'stroke-width': 1,
	        opacity: 1},
		xField:'time',
		yField:'previousClose',
		showMarkers: false,
		tips:{trackMouse:true,
		width:115,
		height:20,
		layout:'fit',
		renderer:function(storeItem,item){
			time=timeFormatter(item.value[0],me.dataDateFormat);
			//if(time.substring(6,8)=='00')
				time=time.substring(0,5);
			/*var title=time+", "+formatValNum(item.value[1]);*/
			var title="Indice veille : "+formatValNum(item.value[1]);
			this.setTitle("<span style='font-size:9px;font-weight: normal;'>"+title+"</span>");
		}}};
	}
	// ***
	me.callParent([config]);
},
reloadData:function(data){
	try {
		this.chartDataConf=ceateSensibleValueStepsCal(data,this.dataDateFormat,this.minTime,this.maxTime);
		if(this.sens){
			this.chartDataConfx=getSensibleValueAxisStepsCal(data);
		}
		//if(this.chartDataConf.data.length==0)
		if(this.chartDataConf.data.length <= 1)
			this.hide();
		else
			this.show();
		this.store.loadData(this.chartDataConf.data);
	} catch(err) {
		alert(err);
	}
},
clearData:function(){
	this.reloadData([]);
},
addColGrid:function(dataIndex,type,format){
	this.fildsGrid.push({name:dataIndex,
	type:type,
	dateFormat:format});
}});

// *******************************************************************

	Ext.define('bource.view.BestTransactionGrid',{extend:'bource.Grid',
	constructor:function(config){
		config=config||{};
		var me=this;
		config["defineModel"]=true;
		config["modelName"]="BestTransactionGrid";
		config["title"]=Drupal.t('Texte');
		config["height "]=130;
		this.colsGrid=new Array();
		this.fildsGrid=new Array();
		this.addColGrid(Drupal.t ("Heure"),140,false,'time','time',null,null,null,true);
		this.addColGrid(Drupal.t ("Quantité"),140,false,'qte','float',null,null,'right',true);
		this.addColGrid(Drupal.t ("Prix"),150,false,'value','float',defaultRender,null,'right',true);
		this.autoExpandColumn='heure';
		me.callParent([config]);
	}});
	Ext.define('bource.view.BestLimitGrid',{extend:'bource.Grid',
	constructor:function(config){
		config=config||{};
		var me=this;
		config["height "]=130;
		config["defineModel"]=true;
		config["modelName"]="BestLimitGrid";
		config["title"]=Drupal.t ('Meilleures Limites');
		this.colsGrid=new Array();
		this.fildsGrid=new Array();
		this.addColGrid(Drupal.t ("Heure"),60,true,'timeAchat','time',defaultRenderTimeA,null);
		this.addColGrid(Drupal.t ("Ordres"),50,true,'ordreAchat','int',defaultRenderQuantity,null);
		this.addColGrid(Drupal.t ("Quantité"),60,true,'quantiteAchat','int',defaultRenderQuantity,null,'right');
		this.addColGrid(Drupal.t ("Achat"),50,true,'prixAchat','string',defaultRenderPrice,null,'right');
		this.addColGrid(Drupal.t ("Vente"),50,true,'prixVente','string',defaultRenderPrice,null,'right');
		this.addColGrid(Drupal.t ("Quantité"),60,true,'quantiteVente','int',defaultRenderQuantity,null,'right');
		this.addColGrid(Drupal.t ("Ordres"),50,true,'ordreVente','int',defaultRenderQuantity,null,'right');
		this.addColGrid(Drupal.t ("Heure"),60,true,'timeVente','time',defaultRenderTimeV,null,'right');
		this.autoExpandColumn='Heure';
		me.callParent([config]);
	}});
	Ext.define('bource.view.BestLimitGridA',{extend:'bource.Grid',
		constructor:function(config){
			config=config||{};
			var me=this;
			config["height "]=130;
			config["defineModel"]=true;
			config["modelName"]="BestLimitGrid";
			config["cls"] = "custom-float";
			config["title"]=Drupal.t ('Meilleures Limites');
			this.colsGrid=new Array();
			this.fildsGrid=new Array();
			this.addColGrid(Drupal.t ("Heure"),63,false,'timeAchat','time',defaultRenderTimeA,null,'right',false);
			this.addColGrid(Drupal.t ("Ordres"),53,false,'ordreAchat','int',defaultRenderQuantity,null,'right',false);
			this.addColGrid(Drupal.t ("Quantité"),63,false,'quantiteAchat','int',defaultRenderQuantity,null,'right',false);
			this.addColGrid(Drupal.t ("Achat"),53,false,'prixAchat','float',defaultRenderPrice,null,'right',false);
			this.autoExpandColumn='Heure';
			this.sorters = [  { property : 'prixAchat',  direction: 'DESC'  }];
			me.callParent([config]);
		}});
	Ext.define('bource.view.BestLimitGridV',{extend:'bource.Grid',
		constructor:function(config){
			config=config||{};
			var me=this;
			config["height "]=130;
			config["defineModel"]=true;
			config["modelName"]="BestLimitGrid";
			config["cls"] = "custom-float2";
			//config["title"]=Drupal.t ('Meilleures Limites');
			config["title"] = " &nbsp; ";
			this.colsGrid=new Array();
			this.fildsGrid=new Array();
			this.addColGrid(Drupal.t ("Vente"),53,false,'prixVente','float',defaultRenderPrice,null,'right',false);
			this.addColGrid(Drupal.t ("Quantité"),63,false,'quantiteVente','int',defaultRenderQuantity,null,'right',false);
			this.addColGrid(Drupal.t ("Ordres"),53,false,'ordreVente','int',defaultRenderQuantity,null,'right',false);
			this.addColGrid(Drupal.t ("Heure"),63,false,'timeVente','time',defaultRenderTimeV,null,'right',false);
			this.autoExpandColumn='Heure';
			this.sorters = [  { property : 'prixVente',  direction: 'ASC'  }];
			me.callParent([config]);
		}});
	Ext.define('bource.view.LeftFormBox',{extend:'bource.view.FormBox',
		constructor:function(config){
			config=config||{};
			config["columnWidth"]=0.4;
			this.colsGrid=new Array();
                        this.id='firstOne';
			this.addColGrid(Drupal.t('CTO'),'cto',50);
			this.addColGrid(Drupal.t('QTO'),'qto',50);
			this.addColGrid(Drupal.t('VTO'),'vto',50);
			this.addColGrid(Drupal.t('Qte.'),'quantite',50);
			this.addColGrid(Drupal.t('Cap.'),'volume',50);
			this.callParent([config]);
		}});
		Ext.define('bource.view.AvFormBox',{extend:'bource.view.FormBox',
		constructor:function(config){
			config=config||{};
			config["columnWidth"]=0.3;
			this.colsGrid=new Array();
			this.addColGrid(Drupal.t ('Veille'),'veille',50);
			this.addColGrid(Drupal.t ('Ouv.'),'open',50);
			this.addColGrid(Drupal.t ('Der.'),'last',50);
			this.addColGrid(Drupal.t ('Var.'),'percentChange',50);
			this.addColGrid(Drupal.t ('Etat'),'state',50);
			this.callParent([config]);
		}});
		Ext.define('bource.view.RigthFormBox',{extend:'bource.view.FormBox',
		constructor:function(config){
			config=config||{};
			config["columnWidth"]=0.3;
			this.colsGrid=new Array();
			this.addColGrid(Drupal.t ('S.haut'),'seuilHaut',50);
			this.addColGrid(Drupal.t ('P.haut'),'phaut',50);
			this.addColGrid(Drupal.t ('P.bas'),'pbas',50);
			this.addColGrid(Drupal.t ('S.bas'),'seuilBas',50);
			this.addColGrid(Drupal.t ('H.ouv.'),'houv',50);
			this.callParent([config]);
		}});
	Ext.define('bource.view.InstrumentFormPanel',{extend:'Ext.form.Panel',
	constructor:function(config){
		var me=this;
		config=config||{};
		config["layout"]="column";
		config["title"]=Drupal.t ("Synthèse Valeur");
		config["collapsible "]=true;
		config["waitMsgTarget"]=true;
		this.rigthFormBox=Ext.create('bource.view.RigthFormBox');
		this.avFormBox=Ext.create('bource.view.AvFormBox');
		this.leftFormBox=Ext.create('bource.view.LeftFormBox');
		config["items"]=[this.rigthFormBox,this.avFormBox,this.leftFormBox];
		me.callParent([config]);
	}});
	Ext.define('bource.view.BestTransactionGridPanelChart',{extend:'Ext.tab.Panel',
	constructor:function(config){
		var me=this;
		config=config||{};
		config["title"]=Drupal.t ('Intradays');
		config["activeTab"]=0;
		this.stockGrid=Ext.create('bource.view.BestTransactionGrid',{defineModel:true});
		this.stockChart=Ext.create('bource.Chart',{bvmtApi:config["bvmtApi"],
		sens:true,
		dataDateFormat:"H:i:s",
		width:400,
		height:120});
		config["items"]=[this.stockGrid,Ext.create('Ext.panel.Panel',{title:Drupal.t("Graph."),
		items:[this.stockChart]})];
		me.callParent([config]);
	},
	reloadData:function(data){
		this.stockChart.reloadData(data);
		this.stockGrid.reloadData(data);
	}});
	Ext.define('bource.view.InstrumentViewPanel',{extend:'Ext.panel.Panel',
	constructor:function(config){
		var me=this;
		this.instrementId=config.instrementId;
		this.url=config.url;
		config=config||{};
		//config["title"]="Synthèse Valeur";
		if(!config["width"])
			config["width"]=500;
		if(!config["height"])
			config["height"]=550;
		config["layout"]="anchor";
		this.formPanel=Ext.create('bource.view.InstrumentFormPanel',{anchor:'100% 32%'});
		this.gridBestLimitData=Ext.create('bource.view.BestLimitGrid',{anchor:'100% 32%'});
		this.gridBestTransactionData=Ext.create('bource.view.BestTransactionGridPanelChart',{anchor:'100% 36%'});
		config["items"]=[this.formPanel,this.gridBestLimitData,this.gridBestTransactionData];
		me.callParent([config]);
	},
	loadFormPanal:function(record){
		record=record.data;
		if(record.vto){
			record.vto=record.vto+"%";
		} else {
			record.vto= ".";
		}
		if(!record.cto) {
			record.cto= ".";
		} else {
			record.cto = formatValNum(record.cto);
		}
		
		if(!record.qto) {
			record.qto= ".";
		}
		
		record.percentChange=record.percentChange+"%";
		
		if(record.previousClose)
			 record.previousClose = formatValNum(record.previousClose);
		if(record.value)
			 record.value = formatValNum(record.value);
		if(record.phaut)
			 record.phaut = formatValNum(record.phaut);
		else
			record.phaut= ".";
		if(record.pbas)
			 record.pbas = formatValNum( record.pbas);
		else
			record.pbas= ".";
		if(record.ouverture)
			record.ouverture = formatValNum(record.ouverture);
		else
			record.ouverture= ".";
		
		if(record.seuilHaut)
			record.seuilHaut = formatValNum(record.seuilHaut);
		if(record.seuilBas)
			record.seuilBas = formatValNum(record.seuilBas);
		if(record.veille)
			record.veille = formatValNum(record.veille);
		if(record.open)
			record.open = formatValNum(record.open);
		if(record.last)
			record.last = formatValNum(record.last);
		else
			record.last= ".";
		
		this.formPanel.getForm().setValues(record);
		//this.setTitle("Synthèse Valeur :"+record.valuer);
		rec=record.bestLimits;
		if(rec) {
			this.gridBestLimitData.reloadData(rec);
		}
		var rec=record.bestTransaction;
		if(rec)
			this.gridBestTransactionData.reloadData(rec);
	},
	updateView:function(){
		var me=this;
		var _this=me;
		var myMask=mask(_this);
		Ext.Ajax.request({url:me.url+"/bvmt.bvmtService",
		params:{action:"getInstrument",
		instrumentId:me.instrementId},
		success:function(response){
			myMask.hide();
			value=translateLabels(response.responseText);
			value=Ext.decode(value);
			if(value.success) {
				_this.loadFormPanal(value);
			} else if(value.message) {
				Ext.Msg.show({title:"Error",
				msg:value.message,
				buttons:Ext.MessageBox.OK,
				icon:Ext.MessageBox.INFO});
			}
		},
		failure:function(result,request){
			myMask.hide();
			fn_AKExt(result.responseText,'Error');
		}});
	}});
	Ext.define('bource.view.InstrumentView',{extend:'Ext.Window',
	alias:'bource.view.Desktop',
	constructor:function(config){
		var me=this;
		this.instrementId=config.instrementId;
		this.url=config.url;
		config=config||{};
		//this.cpanel=Ext.create('bource.view.InstrumentViewPanel');
		config["title"]=Drupal.t ("Synthèse Valeur");
		config["closeAction "]='destroy';
		config["closable"]=false;
		config["width"]=500;
		config["tools"]=[{type:'close',handler:function(){me.destroy()}},{type:'help'}];
		config["height"]=560;
		config["buttons"]=[{text:Drupal.t ("Fermer")+"   &nbsp;&nbsp;",
			icon:""+Drupal.settings.basePath+"sites/all/themes/adaptivetheme/at_subtheme/mmtp/resources/themes/images/close-button.png",
			handler:function(){
				me.destroy();
			}}];
		config["layout"]="anchor";
			
		this.formPanel=Ext.create('bource.view.InstrumentFormPanel',{anchor:'100% 30%'});
		//this.gridBestLimitData=Ext.create('bource.view.BestLimitGrid',{anchor:'100% 35%'});
		
		this.gridBestLimitDataA=Ext.create('bource.view.BestLimitGridA',{anchor:'50% 32%'});
		this.gridBestLimitDataV=Ext.create('bource.view.BestLimitGridV',{anchor:'50% 32%'});
		
		this.gridBestTransactionData=Ext.create('bource.view.BestTransactionGridPanelChart',{anchor:'100% 35%'});
		
		config["items"]=[this.formPanel,this.gridBestLimitDataA,this.gridBestLimitDataV,this.gridBestTransactionData];
		me.callParent([config]);
	},
	loadFormPanal:function(record){
		record=record.data;
		
		if(record.vto){
            record.vto=record.vto+"%";
		} else {
			record.vto= ".";
		}
		if(!record.cto) {
			record.cto= ".";
		}
		if(!record.qto) {
			record.qto= ".";
		}
		
        record.percentChange=record.percentChange+"%";
		if(record.previousClose)
			 record.previousClose = formatValNum(record.previousClose);
		else
			record.previousClose= ".";
		if(record.value)
			 record.value = formatValNum(record.value);
		if(record.phaut)
			 record.phaut = formatValNum(record.phaut);
		else
			record.phaut= ".";
		if(record.pbas)
			 record.pbas = formatValNum( record.pbas);
		else
			record.pbas= ".";
		if(record.ouverture)
			record.ouverture = formatValNum(record.ouverture);
		else
			record.ouverture= ".";
		if(record.ouv)
			record.ouv = formatValNum(record.ouv);
		else
			record.ouv= ".";
		if(record.open)
			record.open = formatValNum(record.open);
		else
			record.open= ".";
		if(record.last)
			record.last = formatValNum(record.last);
		else
			record.last= ".";
		if(record.seuilHaut)
			record.seuilHaut = formatValNum(record.seuilHaut);
		if(record.seuilBas)
			record.seuilBas = formatValNum(record.seuilBas);
		if(record.veille)
			record.veille = formatValNum(record.veille);
		
		if(record.quantite) {
			record.quantite = formatValNumQuantity(record.quantite);
		}else{
			record.quantite =".";
		}
		if(record.volume) {
			record.volume = formatValNum(record.volume);
		}else{
			record.volume =".";
		}
		
		this.formPanel.getForm().setValues(record);
		
		//this.setTitle("Synthèse Valeur :"+record.valuer);
		this.setTitle(""+record.valuer + " ("+record.id+")");
		rec=record.bestLimits;
		if(rec) {
			//console.dir(rec);
			var recachat = new Array();
			var recvente = new Array();
			for (var i = 0; i < rec.length; i++) {
			    if(rec[i].ordreAchat != 0){
			    	if(rec[i].prixAchat == "-2"){
			    		rec[i].prixAchat = "999999";
			    	} else if(rec[i].prixAchat == "-1"){
			    		rec[i].prixAchat = "999998";
			    	}
			    	recachat.push(rec[i]);
			    }
			    if(rec[i].ordreVente != 0){
			    	recvente.push(rec[i]);
			    }
			}
			this.gridBestLimitDataA.reloadDataBest(recachat);
			this.gridBestLimitDataV.reloadDataBest(recvente);
			//gridBestLimitDataA
		}
		var rec=record.bestTransaction;
		if(rec)
			this.gridBestTransactionData.reloadData(rec);
	},
	updateView:function(){
		var me=this;
		var _this=me;
		//var myMask=mask(_this);
		Ext.Ajax.request({url:me.url+"/bvmt.bvmtService",
		params:{action:"getInstrument",
		instrumentId:me.instrementId},
		success:function(response){
			//myMask.hide();
			value=translateLabels(response.responseText);
			value=Ext.decode(value);
			if(value.success) {
				_this.loadFormPanal(value);
			} else if(value.message) {
				Ext.Msg.show({title:"Error",
				msg:value.message,
				buttons:Ext.MessageBox.OK,
				icon:Ext.MessageBox.INFO});
			}
		},
		failure:function(result,request){
			//myMask.hide();
			fn_AKExt(result.responseText,'Error');
		}});
	}});

// *****************************************************************************
	Ext.define('bource.view.InstrumentGrid',{extend:'bource.Grid',
		alias:'bource.view.InstrumentGrid',
		constructor:function(config){
			config=config||{};
			var me=this;
			config["border"]=false;
			config["modelName"]="Instrument";
			config["defineModel"]=true;
			config["features"] =  [{
		        ftype: 'summary'
		    }];
			/*config["dockedItems"]=[{
                xtype: 'toolbar',
                dock: 'top',
                items: [{
                    xtype: 'exporterbutton',
                    //component: me,
                    store : config["store"],
                    text: 'Excel',
                    formatter: 'csv'
                }]
            }];*/
			
			this.colsGrid=new Array();
			this.fildsGrid=new Array();
			this.hasManys=new Array();
			
			this.addActionColGrid(""+Drupal.settings.basePath+"sites/all/themes/adaptivetheme/at_subtheme/mmtp/resources/themes/images/detail.png",Drupal.t ("Détails"),function(grid,rowIndex,colIndex){
				var record=grid.getStore().getAt(rowIndex);
				var desktop=Ext.create('bource.view.InstrumentView',{url:me.bvmtApi.useServer.substring(0,me.bvmtApi.useServer.length-7),
				instrementId:record.get("id")});
				desktop.show();
				desktop.updateView();
				desktop.focus();
			});
			
			this.addColGridHeight(Drupal.t ("Valeur"),120,true,'valuer','string',null,'count','left',19,null,titleSummary);//
			this.addColGridHeight(Drupal.t ("Veille"),60,true,'veille','float',defaultRender,null,'right',19);
			this.addColGridHeight(Drupal.t ("CTO"),50,true,'cto','float',defaultRender,null,'right',19);
			this.addColGridHeight(Drupal.t ("Var."),60,true,'vto','float',changeVarIns,null,'right',19);
			this.addColGridHeight(Drupal.t ("Etat"),50,true,'state','string',defaultRender,null,'right',19);
			this.addColGridHeight(Drupal.t ("Ouv."),75,true,'open','float',defaultRender,null,'right',19);
			this.addColGridHeight(Drupal.t ("Dernier"),75,true,'last','float',changeDernier,null,'right',19);
			this.addColGridHeight(Drupal.t ("Var."),60,true,'percentChange','float',changeVar,null,'right',19);
			this.addColGridHeight(Drupal.t ("Quantité_"),60,true,'quantite','int',defaultRenderQuantity,'sum','right',19,null,defaultRenderQuantitySummary);
			this.addColGridHeight(Drupal.t ("Capitaux"),90,true,'volume','float',defaultRender,'sum','right',19,null,defaultRenderSummary);
			this.addColGridHeight(Drupal.t ("+ Bas"),50,true,'pbas','float',defaultRender,null,'right',19);
			this.addColGridHeight(Drupal.t ("+ Haut"),50,true,'phaut','float',defaultRender,null,'right',19);
			this.addColGridHeight(Drupal.t ("Heure_"),75,true,'time','time',defaultRender,null,'right',19);
			this.addColGridHeight(Drupal.t ("Nbr.Tr"),60,true,'nbrTrans','int',null,null,'right',19);
			this.addFiledGrid('id','string');
			this.addFiledGrid('marche','string');
			this.addFiledGrid('qteAchat','float');
			this.addFiledGrid('prixAchat','float');
			this.addFiledGrid('qteVente','float');
			this.addFiledGrid('vto','float');
			this.addFiledGrid('seuilBas','float');
			this.addFiledGrid('seuilHaut','float');
			this.addFiledGrid('percentChange','float');
			this.addFiledGrid('ref','string');
			this.autoExpandColumn='id';
			me.callParent([config]);
		}});
		Ext.define('bource.view.InstrumentPanel',{extend:'Ext.panel.Panel',
		alias:'bource.view.InstrumentPanel',
		constructor:function(config){
			var me=this;
			config=config||{};
			config["region"]='center';
			config["title"]='';
			config["layout"]='fit';
			config["border"]=false;
			config["id"]="InstrumentPanel";
			config["autoScroll"] = true;
			config["width"]='100%';
			config["height"]='700px';
                        config["fixed"] = true;
			var menuConf=getMenuConf(me);
			
			config["tbar"]=menuConf;
			config["region"]='center';
			this.stockGrid=Ext.create('bource.view.InstrumentGrid',{bvmtApi:config["bvmtApi"],
			id:"instrumentGrid"});
			config["items"]=[this.stockGrid];
			me.callParent([config]);
		},
		addMenuGroupInstrument:function(menuConf,group,iconCls,id){
			var _this=this;
			menuConf.push({text:titleGroup[group],
			iconCls:iconCls,
			id:id,
			handler:function(){
				_this.bvmtApi.reload({group:group,
				isInstrument:true});
				//Ext.getCmp("InstrumentPanel").setTitle("Marché en différé : "+titleGroup[group]);
			}});
		},
		addMenuStatus:function(menuConf,group,iconCls,id){
			menuConf.push({text:titleGroup[group],
			id:"noteContainer",
			xtype:'container',
			tpl:'<table><tr><td nowrap><img src="'+Drupal.settings.basePath+'sites/all/themes/adaptivetheme/at_subtheme/mmtp/resources/themes/images/notification.png" width="16" height="16" style="vertical-align:middle;"><span style="vertical-align:middle">{name} </span></td></tr></table>',
			data:{name:'&nbsp;'}});
		},
		addMenuItem:function(menuConf,idLabel,iconCls,menuItem,id){
			menuConf.push({text:titleGroup[idLabel],
			id:id,
			iconCls:iconCls,
			menu:menuItem});
		},
		updateNote:function(text){
			Ext.getCmp('noteContainer').update({name:text});
		},
		addSep:function(menuConf){
			menuConf.push('-');
		}});
// ****************************************************************
		
Ext.define('bource.view.IndexIntradaysGrid',{extend:'bource.Grid',
	constructor:function(config){
		config=config||{};
		var me=this;
		config["defineModel"]=true;
		config["modelName"]="IndexLastTransaction";
		config["title"]=Drupal.t('Texte');
		config["height"]=130;
		this.colsGrid=new Array();
		this.fildsGrid=new Array();
		this.addColGrid(Drupal.t ("Heure"),185,true,'time','time',null,null,'center');
		//this.addColGrid("Quantité",60,true,'qte','float',defaultRender,null);
		this.addColGrid(Drupal.t ("Valeur"),185,true,'value','float',defaultRender,null,'center');
		this.autoExpandColumn='heure';
		me.callParent([config]);
	}});
	Ext.define('bource.view.LeftIndexFormBox',{extend:'bource.view.FormBox',
	constructor:function(config){
		config=config||{};
		config["columnWidth"]=0.5;
		this.colsGrid=new Array();
		this.addColGrid(Drupal.t ('Veille'),'previousClose',50);
		this.addColGrid(Drupal.t ('Dernier'),'value',50);
		this.addColGrid(Drupal.t ('Variation'),'percentChange',50);
		this.callParent([config]);
	}});
	Ext.define('bource.view.RigthIndexFormBox',{extend:'bource.view.FormBox',
	constructor:function(config){
		config=config||{};
		config["columnWidth"]=0.5;
		this.colsGrid=new Array();
		this.addColGrid(Drupal.t ('P.haut'),'phaut',50,80);
		this.addColGrid(Drupal.t ('P.bas'),'pbas',50,80);
		this.addColGrid(Drupal.t ('Ouv.'),'ouverture',50,80);
		this.addColGrid(Drupal.t ('Var.Année'),'variationAnnee',50,80,'variationAnneePourcentage');
		this.callParent([config]);
	}});
	Ext.define('bource.view.IndexFormPanel',{extend:'Ext.form.Panel',
	constructor:function(config){
		var me=this;
		config=config||{};
		config["layout"]="column";
		config["collapsible "]=true;
		config["waitMsgTarget"]=true;
		this.rigthFormBox=Ext.create('bource.view.RigthIndexFormBox');
		this.leftFormBox=Ext.create('bource.view.LeftIndexFormBox');
		config["items"]=[this.rigthFormBox,this.leftFormBox];
		me.callParent([config]);
	}});
	Ext.define('bource.view.IndexIntradaysPanelChart',{extend:'Ext.tab.Panel',
	constructor:function(config){
		var me=this;
		config=config||{};
		config["title"]=Drupal.t ('Intradays');
		config["activeTab"]=0;
		this.stockGrid=Ext.create('bource.view.IndexIntradaysGrid',{defineModel:true});
		this.stockChart=Ext.create('bource.Chart',{bvmtApi:config["bvmtApi"],
		dataDateFormat:"H:i:s",
		width:320,
		height:130});
		config["items"]=[this.stockGrid,Ext.create('Ext.panel.Panel',{title:Drupal.t("Graphe"),
		items:[this.stockChart]})];
		me.callParent([config]);
	},
	reloadData:function(data){
		this.stockChart.reloadData(data);
		this.stockGrid.reloadData(data);
	}});
	Ext.define('bource.view.IndexViewPanel',{extend:'Ext.panel.Panel',
	constructor:function(config){
		var me=this;
		this.indexId=config.indexId;
		this.url=config.url;
		config=config||{};
		config["title"]=Drupal.t ("Synthèse");
		if(!config["width"])
			config["width"]=500;
		if(!config["height"])
			config["height"]=550;
		config["layout"]="anchor";
		this.formPanel=Ext.create('bource.view.IndexFormPanel',{anchor:'100% 30%'});
		this.gridBestTransactionData=Ext.create('bource.view.IndexIntradaysPanelChart',{anchor:'100% 70%'});
		config["items"]=[this.formPanel,this.gridBestTransactionData];
		me.callParent([config]);
	},
	loadFormPanal:function(record){
		record=record.data;
         
		 record.variationAnnee=record.variationAnnee+"%";
         record.percentChange=record.percentChange+"%";
         
		 if(record.previousClose)
			 record.previousClose = formatValNum(record.previousClose);
		 if(record.value)
			 record.value = formatValNum(record.value);
		 if(record.phaut)
			 record.phaut = formatValNum(record.phaut);
		 if(record.pbas)
			 record.pbas = formatValNum( record.pbas);
		if(record.ouverture)
			record.ouverture = formatValNum(record.ouverture);
		
		this.formPanel.getForm().setValues(record);
		//this.setTitle("Indice :"+record.indice);
		var rec=record.lastTransaction;
		if(rec)
			this.gridBestTransactionData.reloadData(rec);
	},
	updateView:function(){
		var me=this;
		var _this=me;
		var myMask=mask(_this);
		Ext.Ajax.request({url:me.url+"/bvmt.bvmtService",
		params:{action:"getIndex",
		indexId:me.indexId},
		success:function(response){
			myMask.hide();
			value=translateLabels(response.responseText);
			value=Ext.decode(value);
			if(value.success) {
				_this.loadFormPanal(value);
			} else if(value.message) {
				Ext.Msg.show({title:"Error",
				msg:value.message,
				buttons:Ext.MessageBox.OK,
				icon:Ext.MessageBox.INFO});
			}
		},
		failure:function(result,request){
			myMask.hide();
			fn_AKExt(result.responseText,'Error');
		}});
	}});
	Ext.define('bource.view.IndexView',{extend:'Ext.Window',
	alias:'bource.view.Desktop',
	constructor:function(config){
		var me=this;
		this.indexId=config.indexId;
		this.url=config.url;
		config=config||{};
		config["title"]="Index";
		config["closeAction "]='destroy';
		config["width"]=500;
		config["height"]=400;
		config["buttons"]=[{text:Drupal.t ("Fermer")+"   &nbsp;&nbsp;",
			icon:""+Drupal.settings.basePath+"sites/all/themes/adaptivetheme/at_subtheme/mmtp/resources/themes/images/close-button.png",
		handler:function(){
			me.destroy();
		}}];
		config["layout"]="anchor";
		this.formPanel=Ext.create('bource.view.IndexFormPanel',{anchor:'100% 50%'});
		this.gridBestTransactionData=Ext.create('bource.view.IndexIntradaysPanelChart',{anchor:'100% 50%'});
		config["items"]=[this.formPanel,this.gridBestTransactionData];
		me.callParent([config]);
	},
	loadFormPanal:function(record){
		record=record.data;
		record.variationAnnee=record.variationAnnee+"%";
		record.percentChange=record.percentChange+"%";
		
		this.formPanel.getForm().setValues(record);
		this.setTitle("Indice :"+record.indice);
		var rec=record.lastTransaction;
		if(rec)
		this.gridBestTransactionData.reloadData(rec);
	},
	updateView:function(){
		var me=this;
		var _this=me;
		var myMask=mask(_this);
		Ext.Ajax.request({url:me.url+"/bvmt.bvmtService",
		params:{action:"getIndex",
		indexId:me.indexId},
		success:function(response){
			myMask.hide();
			value=translateLabels(response.responseText);
			value=Ext.decode(value);
			if(value.success) {
				_this.loadFormPanal(value);
			} else if(value.message) {
				Ext.Msg.show({title:"Error",
				msg:value.message,
				buttons:Ext.MessageBox.OK,
				icon:Ext.MessageBox.INFO});
			}
		},
		failure:function(result,request){
			myMask.hide();
			fn_AKExt(result.responseText,'Error');
		}});
	}});
	// ***************************************************************
	
Ext.define('bource.view.IndexGrid',{extend:'bource.Grid',
	alias:'bource.view.IndexGrid',
	constructor:function(config){
		config=config||{};
		var me=this;
		var heightGrid = 19;
		config["border"]=false;
		config["modelName"]="Index";
		this.colsGrid=new Array();
		//config["height"]='240px';
		this.fildsGrid=new Array();
		if(config["sorters"])
			this.sorters = config["sorters"];
		if(config["heightGrid"])
			heightGrid = config["heightGrid"];
		if(!config["hideicon"]){
			this.addActionColGridWidth(""+Drupal.settings.basePath+"sites/all/themes/adaptivetheme/at_subtheme/mmtp/resources/themes/images/detail.png",Drupal.t ("Détails"),function(grid,rowIndex,colIndex){
				var record=grid.getStore().getAt(rowIndex);
				document.location.href = Drupal.settings.basePath+ Drupal.settings.pathPrefix + "compositions/"+record.get("id");
				//var record=grid.getStore().getAt(rowIndex);
				//var desktop=Ext.create('bource.view.IndexView',{url:me.bvmtApi.useServer.substring(0,me.bvmtApi.useServer.length-7),
					//indexId:record.get("id")});
				//desktop.show();
				//desktop.updateView();
				//desktop.focus();
			}, 17);
		}
		this.addColGridHeight(Drupal.t ("Indice"),config["widthIndice"],false,'indice','string',null,null,'left',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Veille"),config["widthVeille"],false,'previousClose','float',defaultRender,null,'right',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Dernier"),config["widthDernier"],false,'value','float',changeDernierIndex,null,'right',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Var."),config["widthVar"],false,'percentChange','float',changeVarIndex,null,'right',heightGrid,true);
		this.addFiledGrid('id','string');
		this.hasManys=new Array();
		this.addManyAssociationFiled('IndexLastTransaction','lastTransaction');
		this.autoExpandColumn='id';
		me.callParent([config]);
	}});

// ****************************************************************************
//***************************************************************

Ext.define('bource.view.IndexGridAPP',{extend:'bource.Grid',
	alias:'bource.view.IndexGridAPP',
	constructor:function(config){
		config=config||{};
		var me=this;
		config["border"]=false;
		config["modelName"]="Index";
		this.colsGrid=new Array();
		/*config["height"]='240px';*/
		this.fildsGrid=new Array();
		this.addActionColGridWidth("","",function(grid,rowIndex,colIndex){
			;
		}, 17);
		this.addColGridHeight(Drupal.t ("Indice"),config["widthIndice"],false,'indice','string',null,null,'left',19,true);
		this.addColGridHeight(Drupal.t ("Veille"),config["widthVeille"],false,'previousClose','float',defaultRender,null,'right',19,true);
		this.addColGridHeight(Drupal.t ("Dernier"),config["widthDernier"],false,'value','float',changeDernierIndex,null,'right',19,true);
		this.addColGridHeight(Drupal.t ("Var."),config["widthVar"],false,'percentChange','float',changeVarIndex,null,'right',19,true);
		this.addFiledGrid('id','string');
		this.hasManys=new Array();
		this.addManyAssociationFiled('IndexLastTransaction','lastTransaction');
		this.autoExpandColumn='id';
		me.callParent([config]);
	}});

//****************************************************************************
//****************************************************************************
Ext.define('bource.view.indexSectorielPanel',{extend:'Ext.panel.Panel',
	alias:'bource.view.indexSectorielPanel',
	constructor:function(config){
		config=config||{};
		config["layout"]='fit';
		config["height"]='400';
		/*config["width"]='600';*/
		config["border"]=false;
		this.stockGrid=Ext.create('bource.view.IndexGrid',{defineModel:config["defineModel"],
		id:"indexSec",
		widthIndice:220,
		widthVeille:120,
		widthDernier:120,
		widthVar:140,
		bvmtApi:config["bvmtApi"],
		sorters : [  { property : 'id',  direction: 'ASC'  }]
		});
		config["items"]=[this.stockGrid];
		this.callParent([config]);
	}});

//****************************************************************************
//****************************************************************************
Ext.define('bource.view.indexSectorielPanelDS',{extend:'Ext.panel.Panel',
	alias:'bource.view.indexSectorielPanelDS',
	constructor:function(config){
		config=config||{};
		config["layout"]='fit';
		config["height"]='400';
		/*config["width"]='600';*/
		config["border"]=false;
		this.stockGrid=Ext.create('bource.view.IndexGrid',{defineModel:config["defineModel"],
		id:"indexSec",
		widthIndice:153,
		widthVeille:54,
		widthDernier:70,
		widthVar:45,
		bvmtApi:config["bvmtApi"],
		sorters : [  { property : 'id',  direction: 'ASC'  }]
		});
		config["items"]=[this.stockGrid];
		this.callParent([config]);
	}});

//****************************************************************************
//****************************************************************************
Ext.define('bource.view.indexSectorielPanelDS1920',{extend:'Ext.panel.Panel',
	alias:'bource.view.indexSectorielPanelDS',
	constructor:function(config){
		config=config||{};
		config["layout"]='fit';
		config["height"]='420';
		/*config["width"]='600';*/
		config["border"]=false;
		this.stockGrid=Ext.create('bource.view.IndexGrid',{defineModel:config["defineModel"],
		id:"indexSec",
		widthIndice:240,
		widthVeille:80,
		widthDernier:80,
		widthVar:60,
		heightGrid:30,
		bvmtApi:config["bvmtApi"],
		sorters : [  { property : 'id',  direction: 'ASC'  }]
		});
		config["items"]=[this.stockGrid];
		this.callParent([config]);
	}});

//********************************************************************************
//********************************************************************************
//********************************************************************************

Ext.define('bource.view.indexReferencePanel',{extend:'Ext.panel.Panel',
alias:'bource.view.indexItemPanel',
constructor:function(config){
	var me=this;
	config=config||{};
	config["layout"]="anchor";
	//config["height"]="240px";
	config["autoHeight"]="true";
	config["maxHeight"]="240px";
	config["border"]=false;
	this.stockGrid=Ext.create('bource.view.IndexGrid',{bvmtApi:config["bvmtApi"],
	defineModel:true,
	widthIndice:73,
	widthVeille:63,
	widthDernier:73,
	widthVar:62,
	hideicon:config["hideicon"],
	//anchor:'100% 40%',
	id:"indexRef",
	width:288,
	height:90,
	listeners:{itemdblclick:function(grid,record,item,rowIndex,e){
	}}});
	this.stockChart=Ext.create('bource.Chart',{dataDateFormat:"H:i:s",
	//anchor:'100% 60%',
	width:288,
	height:150,
	ispreviousClose:true,
	hideicon:config["hideicon"],
	bvmtApi:config["bvmtApi"],
	id:"indexChart"});
	config["items"]=[this.stockGrid,this.stockChart];
	me.callParent([config]);
}});
//********************************************************************************
//********************************************************************************
//********************************************************************************

Ext.define('bource.view.indexReferencePanelDS1920',{extend:'Ext.panel.Panel',
alias:'bource.view.indexItemPanel',
constructor:function(config){
	var me=this;
	config=config||{};
	config["layout"]="anchor";
	//config["height"]="240px";
	config["autoHeight"]="true";
	config["maxHeight"]="320px";
	config["border"]=false;
	this.stockGrid=Ext.create('bource.view.IndexGrid',{bvmtApi:config["bvmtApi"],
	defineModel:true,
	widthIndice:180,
	widthVeille:100,
	widthDernier:100,
	widthVar:78,
	hideicon:config["hideicon"],
	//anchor:'100% 40%',
	id:"indexRef",
	width:478,
	height:90,
	listeners:{itemdblclick:function(grid,record,item,rowIndex,e){
	}}});
	this.stockChart=Ext.create('bource.Chart',{dataDateFormat:"H:i:s",
	//anchor:'100% 60%',
	width:450,
	height:280,
	ispreviousClose:true,
	hideicon:config["hideicon"],
	bvmtApi:config["bvmtApi"],
	id:"indexChart"});
	config["items"]=[this.stockGrid,this.stockChart];
	me.callParent([config]);
}});
//********************************************************************************
//********************************************************************************
//********************************************************************************

Ext.define('bource.view.indexReferencePanelAPP',{extend:'Ext.panel.Panel',
alias:'bource.view.indexItemPanelAPP',
constructor:function(config){
	var me=this;
	config=config||{};
	config["layout"]="anchor";
	//config["height"]="240px";
	config["autoHeight"]="true";
	config["maxHeight"]="240px";
	config["border"]=false;
	this.stockGrid=Ext.create('bource.view.IndexGrid',{bvmtApi:config["bvmtApi"],
	defineModel:true,
	widthIndice:70,
	widthVeille:60,
	widthDernier:70,
	widthVar:57,
	height:90,
	width:288,
	hideicon:config["hideicon"],
	anchor:'100% 40%',
	id:"indexRef",
	listeners:{itemdblclick:function(grid,record,item,rowIndex,e){
	}}});
	this.stockChart=Ext.create('bource.Chart',{dataDateFormat:"H:i:s",
	anchor:'100% 60%',
	ispreviousClose:true,
	height:150,
	width:"100%",
	hideicon:config["hideicon"],
	bvmtApi:config["bvmtApi"],
	id:"indexChart"});
	config["items"]=[this.stockGrid,this.stockChart];
	me.callParent([config]);
}});//********************************************************************************
//********************************************************************************
//********************************************************************************

Ext.define('bource.view.indexReferencePanelAPPIpad',{extend:'Ext.panel.Panel',
alias:'bource.view.indexItemPanelAPP',
constructor:function(config){
	var me=this;
	config=config||{};
	config["layout"]="anchor";
	//config["height"]="240px";
	config["autoHeight"]="true";
	config["maxHeight"]="380px";
	config["border"]=false;
	this.stockGrid=Ext.create('bource.view.IndexGrid',{bvmtApi:config["bvmtApi"],
	defineModel:true,
	widthIndice:70,
	widthVeille:60,
	widthDernier:70,
	widthVar:57,
	height:90,
	width:288,
	hideicon:config["hideicon"],
	anchor:'100% 40%',
	id:"indexRef",
	listeners:{itemdblclick:function(grid,record,item,rowIndex,e){
	}}});
	this.stockChart=Ext.create('bource.Chart',{dataDateFormat:"H:i:s",
	anchor:'100% 100%',
	ispreviousClose:true,
	height:290,
	width:"100%",
	hideicon:config["hideicon"],
	bvmtApi:config["bvmtApi"],
	id:"indexChart"});
	config["items"]=[ this.stockChart];
	me.callParent([config]);
}});
// ***************************************************************************
Ext.define('bource.view.IndexPanel',{extend:'Ext.panel.Panel',
alias:'bource.view.IndexPanel',
constructor:function(config){
	var me=this;
	config=config||{};
	config["title"]=Drupal.t ('Les Indices');
	config["id"]='indexPanel';
	config["region"]='west';
	config["width"]='50%';
	config["split"]=true;
	config["autoScroll"]=true;
	config["layout"]="anchor";
	config["collapsible"]=true;
	this.indexReference=Ext.create('bource.view.indexReferencePanel',{title:'De reference',
	anchor:'100% 50%',
	bvmtApi:config["bvmtApi"]});
	this.indexSectoriel=Ext.create('bource.view.indexSectorielPanel',{title:'Sectoriel',
	defineModel:false,
	idGrid:"indexSec",
	anchor:'100% 50%',
	bvmtApi:config["bvmtApi"]});
	config["items"]=[this.indexReference,this.indexSectoriel];
	me.callParent([config]);
}});






//********************************************************************************
//********************************************************************************
// ********************************************************************************
Ext.define('bource.view.InstrumentRecapGridDS',{extend:'bource.Grid',
	alias:'bource.view.InstrumentRecapGridDS',
	constructor:function(config){
		config=config||{};
		var me=this;
		config["modelName"]="InstrumentRecap";
		config["defineModel"]=true;
		config["border"]=false;
		var heightGrid = 19;
		if(config["heightGrid"])
			heightGrid = config["heightGrid"];
		this.colsGrid=new Array();
		this.fildsGrid=new Array();
		this.hasManys=new Array();
		this.addColGridHeight(Drupal.t ("Valeur"),130,false,'abrv','string',null,null,'left',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Cours"),75,false,'last','float',defaultRenderState,null,'right',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Var."),80,false,'percentChange','float',changeVarState,null,'right',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Titres"),115,false,'quantite','int',defaultRenderQuantity,null,'right',heightGrid,true);
		
		this.addFiledGrid('valuer','string');
		this.addFiledGrid('veille','string');
		this.addFiledGrid('cto','string');
		this.addFiledGrid('vto','string');
		this.addFiledGrid('state','string');
		this.addFiledGrid('open','string');
		this.addFiledGrid('volume','string');
		this.addFiledGrid('pbas','string');
		this.addFiledGrid('phaut','string');
		this.addFiledGrid('time','string');
		this.addFiledGrid('id','string');
		this.addFiledGrid('marche','string');
		this.addFiledGrid('qteAchat','string');
		this.addFiledGrid('prixAchat','string');
		this.addFiledGrid('qteVente','string');
		this.addFiledGrid('vto','string');
		this.addFiledGrid('seuilBas','string');
		this.addFiledGrid('seuilHaut','string');
		this.addFiledGrid('percentChange','string');
		this.addFiledGrid('ref','string');
		this.addManyAssociationFiled('BestTransactionGrid','bestTransaction');
		this.addManyAssociationFiled('BestLimitGrid','bestLimits');
		this.autoExpandColumn='id';
		me.callParent([config]);
	}});
Ext.define('bource.view.InstrumentRecapGrid2DS',{extend:'bource.Grid',
	alias:'bource.view.InstrumentRecapGrid2DS',
	constructor:function(config){
		config=config||{};
		var me=this;
		config["modelName"]="InstrumentRecap";
		config["defineModel"]=true;
		config["border"]=false;
		var heightGrid = 19;
		if(config["heightGrid"])
			heightGrid = config["heightGrid"];
		this.colsGrid=new Array();
		this.fildsGrid=new Array();
		this.hasManys=new Array();
		this.addColGridHeight(Drupal.t ("Valeur"),130,false,'abrv','string',null,null,'left',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Cours"),75,false,'last','float',defaultRender,null,'right',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Var."),80,false,'percentChange','float',changeVarState,null,'right',heightGrid,true);
		this.addColGridHeight(Drupal.t ("Cap."),115,false,'volume','float',formatValNumQuantity2,null,'right',heightGrid,true);
		
		this.addFiledGrid('valuer','string');
		this.addFiledGrid('veille','string');
		this.addFiledGrid('cto','string');
		this.addFiledGrid('vto','string');
		this.addFiledGrid('state','string');
		this.addFiledGrid('open','string');
		this.addFiledGrid('volume','string');
		this.addFiledGrid('pbas','string');
		this.addFiledGrid('phaut','string');
		this.addFiledGrid('time','string');
		this.addFiledGrid('id','string');
		this.addFiledGrid('marche','string');
		this.addFiledGrid('qteAchat','string');
		this.addFiledGrid('prixAchat','string');
		this.addFiledGrid('qteVente','string');
		this.addFiledGrid('vto','string');
		this.addFiledGrid('seuilBas','string');
		this.addFiledGrid('seuilHaut','string');
		this.addFiledGrid('percentChange','string');
		this.addFiledGrid('ref','string');
		this.addManyAssociationFiled('BestTransactionGrid','bestTransaction');
		this.addManyAssociationFiled('BestLimitGrid','bestLimits');
		this.autoExpandColumn='id';
		me.callParent([config]);
	}});
//********************************************************************************
//********************************************************************************
//********************************************************************************
Ext.define('bource.view.InstrumentRecapGrid',{extend:'bource.Grid',
	alias:'bource.view.InstrumentRecapGrid',
	constructor:function(config){
		config=config||{};
		var me=this;
		config["modelName"]="InstrumentRecap";
		config["defineModel"]=true;
		config["border"]=false;
		this.colsGrid=new Array();
		this.fildsGrid=new Array();
		this.hasManys=new Array();
		//this.addColGrid("Valeur",150,true,'valuer','string',changeGras,'right');//
		//this.addColGridHeight("Valeur",90,false,'valuer','string',null,null,'left',19,true);
		this.addColGridHeight(Drupal.t ("Valeur"),90,false,'abrv','string',null,null,'left',19,true);
		this.addColGridHeight(Drupal.t ("Cours"),60,false,'last','float',defaultRenderState,null,'right',19,true);
		this.addColGridHeight(Drupal.t ("Var."),75,false,'percentChange','float',changeVarState,null,'right',19,true);
		this.addColGridHeight(Drupal.t ("Titres"),65,false,'quantite','int',defaultRenderQuantity,null,'right',19,true);
		
		this.addFiledGrid('valuer','string');
		this.addFiledGrid('veille','string');
		this.addFiledGrid('cto','string');
		this.addFiledGrid('vto','string');
		this.addFiledGrid('state','string');
		this.addFiledGrid('open','string');
		this.addFiledGrid('volume','string');
		this.addFiledGrid('pbas','string');
		this.addFiledGrid('phaut','string');
		this.addFiledGrid('time','string');
		this.addFiledGrid('id','string');
		this.addFiledGrid('marche','string');
		this.addFiledGrid('qteAchat','string');
		this.addFiledGrid('prixAchat','string');
		this.addFiledGrid('qteVente','string');
		this.addFiledGrid('vto','string');
		this.addFiledGrid('seuilBas','string');
		this.addFiledGrid('seuilHaut','string');
		this.addFiledGrid('percentChange','string');
		this.addFiledGrid('ref','string');
		this.addManyAssociationFiled('BestTransactionGrid','bestTransaction');
		this.addManyAssociationFiled('BestLimitGrid','bestLimits');
		this.autoExpandColumn='id';
		me.callParent([config]);
	}});
Ext.define('bource.view.InstrumentRecapGrid2',{extend:'bource.Grid',
	alias:'bource.view.InstrumentRecapGrid2',
	constructor:function(config){
		config=config||{};
		var me=this;
		config["modelName"]="InstrumentRecap";
		config["defineModel"]=true;
		config["border"]=false;
		this.colsGrid=new Array();
		this.fildsGrid=new Array();
		this.hasManys=new Array();
		//this.addColGrid("Valeur",150,true,'valuer','string',changeGras,'right');//
		//this.addColGridHeight("Valeur",90,false,'valuer','string',null,null,'left',19,true);
		this.addColGridHeight(Drupal.t ("Valeur"),65,false,'abrv','string',null,null,'left',19,true);
		this.addColGridHeight(Drupal.t ("Cours"),60,false,'last','float',defaultRender,null,'right',19,true);
		this.addColGridHeight(Drupal.t ("Var."),75,false,'percentChange','float',changeVarState,null,'right',19,true);
		this.addColGridHeight(Drupal.t ("Cap."),90,false,'volume','float',formatValNumQuantity2,null,'right',19,true);
		
		this.addFiledGrid('valuer','string');
		this.addFiledGrid('veille','string');
		this.addFiledGrid('cto','string');
		this.addFiledGrid('vto','string');
		this.addFiledGrid('state','string');
		this.addFiledGrid('open','string');
		this.addFiledGrid('volume','string');
		this.addFiledGrid('pbas','string');
		this.addFiledGrid('phaut','string');
		this.addFiledGrid('time','string');
		this.addFiledGrid('id','string');
		this.addFiledGrid('marche','string');
		this.addFiledGrid('qteAchat','string');
		this.addFiledGrid('prixAchat','string');
		this.addFiledGrid('qteVente','string');
		this.addFiledGrid('vto','string');
		this.addFiledGrid('seuilBas','string');
		this.addFiledGrid('seuilHaut','string');
		this.addFiledGrid('percentChange','string');
		this.addFiledGrid('ref','string');
		this.addManyAssociationFiled('BestTransactionGrid','bestTransaction');
		this.addManyAssociationFiled('BestLimitGrid','bestLimits');
		this.autoExpandColumn='id';
		me.callParent([config]);
	}});
Ext.define('bource.view.InstrumentRecapPanel',{extend:'Ext.tab.Panel',
	alias:'bource.view.InstrumentRecapPanel',
	constructor:function(config){
		var me=this;
		config=config||{};
		//config["title"]='Récap Marché';
		config["title"]='';
		config["layout"]='fit';
		config["id"]="InstrumentRecapPanel";
		//config["region"]='center';
		config["border"]=false;
		config["width"]='290px';
		var menuConf=new Array();
		menuTitreCapItem=new Array();
		this.fhausses=Ext.create('bource.view.InstrumentRecapGrid',{title:Drupal.t ("+F. Hausses"),
		bvmtApi:config["bvmtApi"],
		id:"fhaussesId"});
		this.fbaisses=Ext.create('bource.view.InstrumentRecapGrid',{title:Drupal.t ("+F. Baisses"),
		bvmtApi:config["bvmtApi"],
		id:"fbaissesId" });
		this.fquantite=Ext.create('bource.view.InstrumentRecapGrid',{title:Drupal.t ("+F. Qtés"),
		bvmtApi:config["bvmtApi"],
		id:"fquantiteId"});
		this.fcapitaux=Ext.create('bource.view.InstrumentRecapGrid2',{title:Drupal.t ("+F. Volumes"),
			bvmtApi:config["bvmtApi"],
			id:"fcapitauxId"});
		config["items"]=[this.fhausses,this.fbaisses,this.fquantite,this.fcapitaux];
		me.callParent([config]);
	}});

Ext.define('bource.view.InstrumentRecapPanelDS',{extend:'Ext.tab.Panel',
	alias:'bource.view.InstrumentRecapPanelDS',
	constructor:function(config){
		var me=this;
		config=config||{};
		config["title"]='';
		config["layout"]='fit';
		config["id"]="InstrumentRecapPanel";
		config["border"]=false;
		config["width"]='290px';
		var menuConf=new Array();
		menuTitreCapItem=new Array();
		this.fhausses=Ext.create('bource.view.InstrumentRecapGrid',{title:Drupal.t ("+F. Hausses"),
		bvmtApi:config["bvmtApi"],
		id:"fhaussesId"});
		this.fbaisses=Ext.create('bource.view.InstrumentRecapGrid',{title:Drupal.t ("+F. Baisses"),
		bvmtApi:config["bvmtApi"],
		id:"fbaissesId" });
		this.fquantite=Ext.create('bource.view.InstrumentRecapGrid',{title:Drupal.t ("+F. Qtés"),
		bvmtApi:config["bvmtApi"],
		id:"fquantiteId"});
		this.fcapitaux=Ext.create('bource.view.InstrumentRecapGrid2',{title:Drupal.t ("+F. Volumes"),
			bvmtApi:config["bvmtApi"],
			id:"fcapitauxId"});
		config["items"]=[this.fhausses,this.fbaisses,this.fquantite,this.fcapitaux];
		me.callParent([config]);
	}});

//***************************************************************************
//***************************************************************************


Ext.define('bource.view.InstrumentIntradayView',{extend:'Ext.panel.Panel',
	alias:'bource.view.Desktop',
	constructor:function(config){
		var me=this;
		this.instrementId=config.instrementId;
		this.url=config.url;
		config=config||{};
		config["title"]="";
		config["border"]=false;
		config["layout"]="anchor";
		this.stockChart=Ext.create('bource.Chart',{bvmtApi:config["bvmtApi"],
			sens:true,
			dataDateFormat:"H:i:s",
			width:config["width"],
			height:config["height"],
			anchor:'100% 100%'});
		config["items"]=[ this.stockChart];
		me.callParent([config]);
	},
	loadFormPanal:function(record){
		record=record.data;
		var rec=record.bestTransaction;
		if(rec)
			this.stockChart.reloadData(rec);
	},
	updateView:function(){
		var me=this;
		var _this=me;
		//var myMask=mask(_this);
		Ext.Ajax.request({url:me.url+"/bvmt.bvmtService",
		params:{action:"getInstrument",
		instrumentId:me.instrementId},
		success:function(response){
			//myMask.hide();
			value=translateLabels(response.responseText);
			value=Ext.decode(value);
			if(value.success) {
				_this.loadFormPanal(value);
			} else if(value.message) {
				Ext.Msg.show({title:"Error",
				msg:value.message,
				buttons:Ext.MessageBox.OK,
				icon:Ext.MessageBox.INFO});
			}
		},
		failure:function(result,request){
			//myMask.hide();
			fn_AKExt(result.responseText,'Error');
		}});
	},
	reloadData:function(data){
		this.stockChart.reloadData(data);
	}});


// ***************************************************************************
//***************************************************************************

Ext.define('bource.view.RecapValue',{extend:'Ext.panel.Panel',
	alias:'bource.view.RecapValue',
	constructor:function(config){
		var me=this;
		config=config||{};
		//config["title"]='Recap';
		//config["region"]='west';
		config["border"]=false;
		config["width"]='100%';
		config["split"]=true;
		config["autoScroll"]=true;
		config["layout"]="anchor";
		config["collapsible"]=false;
		rec={text:"",
		id:"recapContainer",
		xtype:'container',
		tpl:'<div>{name}</div>',
		data:{name:'&nbsp;'}};
		config["items"]=[rec];
		me.callParent([config]);
	}});
// ***************************************************************************
Ext.define('bource.view.TikerValue',{extend:'Ext.ux.Marquee',
	alias:'bource.view.TikerValue',
	constructor:function(config){
		config=config||{};
		config["step"]=(Drupal.settings.bvmt_cours.ticker_step)?Drupal.settings.bvmt_cours.ticker_step:4;
		config["id"]="TikerContainer";
		config["interval"]=(Drupal.settings.bvmt_cours.ticker_speed)?Drupal.settings.bvmt_cours.ticker_speed:30;
		config["containerId"]='widget-top';
		config["textElmId"]='tickerDivRightText';
		config["direction"]= (Drupal.settings.bvmt_cours.ticker_directions)?Drupal.settings.bvmt_cours.ticker_directions:'rtl';
		config["textCls"]='marquee-text-'+((Drupal.settings.bvmt_cours.ticker_directions)?Drupal.settings.bvmt_cours.ticker_directions:'rtl');
		config["text"]=[" "];
		this.callParent([config]);
		this.init();
	},
	updateTikerValue:function(value){
		value=Ext.decode(translateLabels(value));
		var text="";
		for ( var i=0; i<value.length; i++) {
			row=value[i];
			var percentChange=row["percentChange"];
			var veille=(row["last"] != '' && row["last"] != 0)?row["last"]:row["veille"];
			text=text+'<li><a href="#">';
			text=text+''+row["abrv"]+'';
			text=text+' <span dir="ltr">'+veille+'';
			if(percentChange>0) {
				text=text+'&nbsp;<img src="'+Drupal.settings.basePath+'sites/all/themes/adaptivetheme/at_subtheme/files/png/flechev.png" width="16px" height="20px"/> (<span style="color:#3acc55;">'+row["percentChange"]+'%</span>)';
			} else if(percentChange<0) {
				text=text+'&nbsp;<img src="'+Drupal.settings.basePath+'sites/all/themes/adaptivetheme/at_subtheme/files/png/fleche2.png" width="16px" height="20px"/> (<span style="color:#f9520c;">'+row["percentChange"]+'%</span>)';
			} else if(percentChange==0&&veille>0) {
				text=text+'&nbsp;<img src="'+Drupal.settings.basePath+'sites/all/themes/adaptivetheme/at_subtheme/files/png/empty.png" width="16px" height="20px"/> ('+row["percentChange"]+'%)';
			} else {
				text=text+".";
			}
			text=text+"</span></a></li>";
		}
		this.restart([text]);
	}});

	Ext.define('bource.view.Desktop',{constructor:function(config){
		Ext.apply(this,config);
	},
	updateView:function(action,value,infoSession){
		if(infoSession) {
			//Ext.getCmp("session").setText("Session :"+infoSession[PARM_INFO_SESSION_TRADING_DATE]+"  "+infoSession[PARM_INFO_SESSION_LAST_INSTRUMENT_TIME]);
			if(Ext.get('seanceIdDiv')) {
				var text = get_session_name(infoSession);
				if(text != "")
					Ext.get('seanceIdDiv').update(text);
			}
			
			if(Ext.get('seanceIdDivMarches')) {
				var text = get_session_name_marches(infoSession);
				if(text != "")
					Ext.get('seanceIdDivMarches').update(text);
			}
		}
		if(action==ACTION_INIT_INSTRUMENT) {
			var grid=Ext.getCmp("instrumentGrid");
			grid.getEl().mask();
			grid.reloadData(Ext.decode(translateLabels(value)));
			grid.getEl().unmask();
		} else if(action==ACTION_INIT_INDEX_SECTORIAL) {
			var grid=Ext.getCmp("indexSec");
			grid.getEl().mask();
			grid.reloadData(Ext.decode(translateLabels(value)));
			grid.getEl().unmask();
		} else if(action==ACTION_INIT_INDEX_REFERENCE) {
			var grid=Ext.getCmp("indexRef");
			if(grid.getEl()){
				grid.getEl().mask();
			}
			value=Ext.decode(translateLabels(value));
			grid.reloadData(value);
			
			var chart=Ext.getCmp("indexChart");
			if(grid.getStore().getCount()>0) {
				var record=grid.getStore().getAt(0);
				if(record.get("lastTransaction")&&Ext.isArray(record.get("lastTransaction"))) {
					if(record.get("lastTransaction").length == 0){
						showHistoGraph = true;
						setTimeout(function(){if(typeof loadAccordionHisto == 'function'){ loadAccordionHisto(); }},500);
					}
					chart.reloadData(record.get("lastTransaction"));
				} else {
					chart.clearData();
				}
			} else {
				chart.clearData();
			}
			if(grid.getEl()){
				grid.getEl().unmask();
			}
		} else if(action==ACTION_UPDATE_INSTRUMENT) {
			value=Ext.decode(translateLabels(value));
			updateGirdView("instrumentGrid",value);
		} else if(action==ACTION_UPDATE_INDEX_SECTORIAL) {
			value=Ext.decode(translateLabels(value));
			updateGirdView("indexSec",value);
		} else if(action==ACTION_UPDATE_INDEX_REFERENCE) {
			//alert(action);
			value=Ext.decode(translateLabels(value));
			updateGirdView("indexRef",value,function(grid,store,record,rowIndex){
				
				if(rowIndex==0) {
					var chart=Ext.getCmp("indexChart");
					if(record.get("lastTransaction")&&Ext.isArray(record.get("lastTransaction"))) {
						chart.reloadData(record.get("lastTransaction"));
					} else {
						chart.reloadData([]);
					}
				}
			});
		} else if(action==ACTION_SEND_MESSAGE) {
			value=Ext.String.format(message[value[PARM_MESSAGE_ID]],value[PARM_ARGUMENT]);
			Ext.getCmp('InstrumentPanel').updateNote(value);
		} else if(action==ACTION_INIT_REACP||action==ACTION_UPDATE_RECAP) {
			
			var emptyData = [[ " ", " ", " ", " ", ],[ " ", " ", " ", " ", ],[ " ", " ", " ", " ", ],[ " ", " ", " ", " ", ],[ " ", " ", " ", " ", ]];
			
			var grid=Ext.getCmp("fhaussesId");
			value=Ext.decode(translateLabels(value));
			var isEmptyH = 0;
			if(value["fhausses"]==""){
				grid.reloadData(emptyData);
				isEmptyH = 1;
			}else{
				grid.reloadData(value["fhausses"]);
			}
			
			var grid=Ext.getCmp("fbaissesId");
			if(value["fbaisses"]=="")
				grid.reloadData(emptyData);
			else
				grid.reloadData(value["fbaisses"]);
			
			
			var grid=Ext.getCmp("fquantiteId");
			if(value["fquantite"]=="")
				grid.reloadData(emptyData);
			else 
				grid.reloadData(value["fquantite"]);
			
			var grid=Ext.getCmp("fcapitauxId");
			
			if(value["fcapitaux"]=="" || isEmptyH == 1)
				grid.reloadData(emptyData);
			else
				grid.reloadData(value["fcapitaux"]);
			
			var e="<table class='table-recap-child'>";
			
			var hausseprct =  parseInt((value["hausses"]  * 100 )/value["cotees"]);
			var baisseprct =  parseInt((value["baisses"]  * 100 )/value["cotees"]);
			var neutreprct = 100 - (hausseprct+baisseprct)-2;
			if(neutreprct < 0) neutreprct =0;
			var neutre = ((parseInt((value["cotees"]))*1) - (parseInt(value["hausses"]) + parseInt(value["baisses"])));
			if(neutre < 0) neutre =0;
			
			var capitauxsplit = value["capitaux"].split(".");
			var capitauxformat = capitauxsplit[0];
			var rgx = /(\d+)(\d{3})/;
			while (rgx.test(capitauxformat)) {
				capitauxformat = capitauxformat.replace(rgx, '$1' + ' ' + '$2');
			}
			
			var quantiteformat = value["quantite"];
			var rgx2 = /(\d+)(\d{3})/;
			while (rgx2.test(quantiteformat)) {
				quantiteformat = quantiteformat.replace(rgx2, '$1' + ' ' + '$2');
			}
			 
			e=e+"<tr><td colspan='2'><div class='avancement'>";
			if(value["hausses"]=='0' && neutre == '0' && value["baisses"]=='0'){
				e = e + "<span class='neutre' style='width:100%;'></span>";
			} else {
				e = e + "<span class='hausse' style='width:"+hausseprct+"%;'></span><span class='neutre' style='width:"+neutreprct+"%;'></span><span class='baisse' style='width:"+baisseprct+"%;'></span>";
			}
			
			e=e+"</div>";
			e=e+"<p>"+Drupal.t ("Hausse")+" :<span class='vert'>"+((value["hausses"]=='0')?'.':value["hausses"])+"</span>  "+Drupal.t ("Inchangé")+"  :<span class='gris'>"+((neutre=='0')?'.':neutre)+"</span> "+Drupal.t ("Baisse")+" : <span class='rouge'>"+((value["baisses"]=='0')?'.':value["baisses"])+"</span></p>";
			e=e+"</td></tr>";
			
			//e=e+"<tr class='tit'><td>Quantité</td><td style='text-align:right;padding-right:30px;'>"+quantiteformat+"</td></tr>";
			// value["nbrTotalValuer"]
			e=e+"<tr class='tit'><td>"+Drupal.t("Valeurs Cotées")+"</td><td style='text-align:right;padding-right:30px;'>"+((value["hausses"]=='0')?'.':value["cotees"]+" / "+value["nbrTotalValuer"]+"")+"</td></tr>";
			e=e+"<tr class='tit'><td>"+Drupal.t("Quantité en titres")+"</td><td style='text-align:right;padding-right:30px;'>"+((quantiteformat=='0')?'.':quantiteformat)+"</td></tr>";
			//e=e+"<tr class='tit'><td style='border:0;'>Capitaux</td><td style='border:0;text-align:right;padding-right:30px;'>"+capitauxformat+"</td></tr>";
			e=e+"<tr class='tit'><td style='border:0;'>"+Drupal.t("Capitaux en DT")+"</td><td style='border:0;text-align:right;padding-right:30px;'>"+((capitauxformat=='0')?'.':capitauxformat)+"</td></tr>";
			e=e+"</table>";
			Ext.getCmp('recapContainer').update({name:e});
		} else if(action==ACTION_INIT_TIKER) {
			if(this.ticker)
				this.ticker.updateTikerValue(value);
		}
	}});

	//********************************************************************************
	//********************************************************************************
	Ext.define('bource.view.InstrumentMyGrid',{extend:'bource.Grid',
		alias:'bource.view.InstrumentMyGrid',
		constructor:function(config){
			config=config||{};
			this.detailRows={};
			var me=this;
			config["border"]=false;
			config["modelName"]="Instrument";
			config["defineModel"]=true;
			config["listeners"]={itemdblclick:function(grid,record,item,rowIndex,e){
				desktop=Ext.create('bource.view.InstrumentView',{url:this.bvmtApi.useServer.substring(0,this.bvmtApi.useServer.length-7),
				instrementId:record.get("id")});
				desktop.show();
				desktop.updateView();
				desktop.focus();
			}};
			
			this.colsGrid=new Array();
			this.fildsGrid=new Array();
			this.hasManys=new Array();
			this.addColGridHeight(Drupal.t("Valeur"),75,true,'valuer','string',null,null,'left',19);//
			this.addColGridHeight(Drupal.t("Veille"),65,true,'veille','float',defaultRender,null,'right',19);
			this.addColGridHeight(Drupal.t("Dernier"),60,true,'last','float',changeDernier,null,'right',19);
			this.addColGridHeight(Drupal.t("Var."),60,true,'percentChange','float',changeVar,null,'right',19);
			this.addColGridHeight(Drupal.t("Quantité"),60,true,'quantite','int',defaultRenderQuantity,null,'right',19);
			this.addFiledGrid('id','string');
			this.addFiledGrid('marche','string');
			this.addFiledGrid('qteAchat','string');
			this.addFiledGrid('prixAchat','string');
			this.addFiledGrid('qteVente','string');
			this.addFiledGrid('vto','string');
			this.addFiledGrid('seuilBas','string');
			this.addFiledGrid('seuilHaut','string');
			this.addFiledGrid('percentChange','string');
			this.addFiledGrid('ref','string');
			this.addManyAssociationFiled('BestTransactionInstrumentModel','bestTransaction');
			this.addManyAssociationFiled('BestLimitInstrumentModel','bestLimits');
			this.autoExpandColumn='id';
			me.callParent([config]);
		}});
	
	
	Ext.define('bource.view.InstrumentMyPanel',{extend:'Ext.panel.Panel',
		alias:'bource.view.InstrumentMyPanel',
		constructor:function(config){
			var me=this;
			config=config||{};
			config["title"]='';
			config["layout"]='fit';
			config["border"]=true;
			config["id"]="InstrumentMyPanel";
			var menuConf=new Array();
			menuTitreCapItem=new Array();
			config["tbar"]=menuConf;
			config["region"]='center';
			this.stockGrid=Ext.create('bource.view.InstrumentMyGrid',{bvmtApi:config["bvmtApi"],
			id:"instrumentGrid"});
			config["items"]=[this.stockGrid];
			me.callParent([config]);
		},
		addMenuGroupInstrument:function(menuConf,group,iconCls,id){
			var _this=this;
			menuConf.push({text:titleGroup[group],
			iconCls:iconCls,
			id:id,
			handler:function(){
				_this.bvmtApi.reload({group:group,
				isInstrument:true});
			}});
		},
		addMenuStatus:function(menuConf,group,iconCls,id){
			menuConf.push({text:titleGroup[group],
			id:"noteContainer",
			xtype:'container',
			tpl:'<table><tr><td nowrap><img src="'+Drupal.settings.basePath+'sites/all/themes/adaptivetheme/at_subtheme/mmtp/resources/themes/images/notification.png" width="16" height="16" style="vertical-align:middle;"><span style="vertical-align:middle">{name} </span></td></tr></table>',
			data:{name:'&nbsp;'}});
		},
		addMenuItem:function(menuConf,idLabel,iconCls,menuItem,id){
			menuConf.push({text:titleGroup[idLabel],
			id:id,
			iconCls:iconCls,
			menu:menuItem});
		},
		updateNote:function(text){
			Ext.getCmp('noteContainer').update({name:text});
		},
		addSep:function(menuConf){
			menuConf.push('-');
		}});
	
	// ****************************************************************************
	Ext.define('bource.view.indexSectorielAppPanel',{extend:'Ext.panel.Panel',
		alias:'bource.view.indexSectorielAppPanel',
		constructor:function(config){
			config=config||{};
			config["layout"]='fit';
			config["height"]=450;
			config["autoScroll"]=true;
			config["border"]=false;
			this.stockGrid=Ext.create('bource.view.IndexGridAPP',{defineModel:config["defineModel"],
			id:"indexSec",
			widthIndice:130,
			widthVeille:75,
			widthDernier:75,
			widthVar:60,
			bvmtApi:config["bvmtApi"]});
			config["items"]=[this.stockGrid];
			this.callParent([config]);
		}});
	
	// ****************************************************************************
	
	Ext.define('bource.view.IndexGridHP',{extend:'bource.Grid',
		alias:'bource.view.IndexGridHP',
		constructor:function(config){
			config=config||{};
			var me=this;
			var heightGrid = 19;
			if(config["heightGrid"])
				heightGrid = config["heightGrid"];
			config["border"]=false;
			config["modelName"]="Index";
			this.colsGrid=new Array();
			if(!config["height"])
				config["height"]='240px';
			this.fildsGrid=new Array();
			this.addColGridHeight(Drupal.t("Indice"),config["widthIndice"],false,'indice','string',null,null,'left',heightGrid,true);
			this.addColGridHeight(Drupal.t("Début"),config["widthVeille"],false,'previousClose','float',defaultRender,null,'right',heightGrid,true);
			this.addColGridHeight(Drupal.t("Fin"),config["widthDernier"],false,'value','float',defaultRender,null,'right',heightGrid,true);
			this.addColGridHeight(Drupal.t("Var."),config["widthVariation"],false,'percentChange','float',changeVarIndex,null,'right',heightGrid,true);
			this.addFiledGrid('id','string');
			this.hasManys=new Array();
			this.addManyAssociationFiled('IndexLastTransaction','lastTransaction');
			this.autoExpandColumn='id';
			me.callParent([config]);
		}});

