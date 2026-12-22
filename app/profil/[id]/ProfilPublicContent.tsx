/* ONGLET PRINCIPAL */

.mainTabs {
  display: flex;
  align-items: center;
  gap: 38px;
  padding: 0;
  margin: 0;
  border-bottom: 1px solid #333;
}

.mainTabs button {
  position: relative;
  padding: 15px 0;
  border: 0;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  background: transparent;
  color: #777;
  font: 12px "DM Mono", monospace;
  letter-spacing: 1.4px;
  cursor: pointer;
  transition: color 0.2s;
}

.mainTabs button.active {
  border-bottom-color: #e43b36;
  color: #fff;
}

.mainTabs button:hover {
  color: white;
}

/* SOUS-ONGLETS */

.subTabs {
  display: flex;
  justify-content: flex-start;
  padding: 9px 14px;
  margin: 15px 0 24px;
  border-left: 2px solid #e43b36;
  background: rgba(255, 255, 255, 0.035);
}

.subTabsButtons {
  display: flex;
  align-items: center;
  gap: 28px;
}

.subTabs button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: #777;
  font: 9px "DM Mono", monospace;
  letter-spacing: 1px;
  cursor: pointer;
  transition: color 0.2s;
}

.subTabs button.active {
  color: #fff;
}

.subTabs button:hover {
  color: #fff;
}

/* COMPTEURS */

.subTabs button span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border: 1px solid #444;
  border-radius: 20px;
  color: #888;
  font: 9px "DM Mono", monospace;
}

.subTabs button.active span {
  border-color: rgba(228, 59, 54, 0.5);
  background: rgba(228, 59, 54, 0.12);
  color: #e43b36;
}
